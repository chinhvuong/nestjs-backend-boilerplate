import { Injectable, Logger } from '@nestjs/common';
import { AuthErrors } from '../errors/auth.errors';
import { JsonWebTokenError, JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { USER_ROLE, USER_STATUS, UserEntity } from '@/modules/users/types';
import { UserRepository } from '@/modules/repositories/repositories/user.repository';
import { SessionRepository } from '@/modules/repositories/repositories/session.repository';
import { LoginBodyDto } from '../dto/login.dto';

import { ChangePasswordBodyDto } from '../dto/change-password.dto';
import { UserForRequest } from '../types';
import { RefreshTokenBodyDto } from '../dto/refresh-token.dto';
import { RegisterBodyDto } from '../dto/register.dto';
import { ConfigService } from '@nestjs/config';
import { EnvironmentConfig } from '@/shared/configs/env.config';
import { JwtPayload, RefreshTokenPayload } from '@/modules/auth/types';
import { SessionEntity } from '@/modules/users/entities/session.entity';
import { Redis } from 'ioredis';
import { InjectRedis } from '@nestjs-modules/ioredis/dist/redis.decorators';
import { accessTokenPayloadExpiredKey } from '../constants/cache';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  private readonly ACCESS_TOKEN_EXPIRATION_TIME_IN_SECONDS: number;
  private readonly REFRESH_TOKEN_EXPIRATION_TIME_IN_SECONDS: number;
  private readonly REFRESH_TOKEN_SECRET: string;
  private readonly ACCESS_TOKEN_SECRET: string;

  constructor(
    private readonly userRepository: UserRepository,
    private readonly sessionRepository: SessionRepository,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService<EnvironmentConfig>,
    @InjectRedis() private readonly redis: Redis,
  ) {
    this.ACCESS_TOKEN_EXPIRATION_TIME_IN_SECONDS =
      +this.configService.getOrThrow<number>(
        'ACCESS_TOKEN_EXPIRATION_TIME_IN_SECONDS',
      );
    this.REFRESH_TOKEN_EXPIRATION_TIME_IN_SECONDS =
      +this.configService.getOrThrow<number>(
        'REFRESH_TOKEN_EXPIRATION_TIME_IN_SECONDS',
      );
    this.REFRESH_TOKEN_SECRET = this.configService.getOrThrow<string>(
      'REFRESH_TOKEN_SECRET',
    );
    this.ACCESS_TOKEN_SECRET = this.configService.getOrThrow<string>(
      'ACCESS_TOKEN_SECRET',
    );
  }

  async login(
    loginDto: LoginBodyDto,
    deviceInfo: {
      userAgent?: string;
      ip?: string;
      deviceId?: string;
      fingerprint?: string;
    },
  ) {
    const user = await this.userRepository.findByEmail(loginDto.email);
    if (!user) {
      throw AuthErrors.userNotFound(loginDto.email);
    }

    // TODO: Detect new device

    const isPasswordValid = await bcrypt.compare(
      loginDto.password,
      user.password,
    );
    if (!isPasswordValid) {
      throw AuthErrors.invalidCredentials();
    }

    const session = await this.sessionRepository.save({
      userId: user.id,
      refreshTokenHash: '',
      isActive: true,
      lastActive: new Date(),
      deviceInfo,
    });
    const result = await this.generateTokens(user, session);

    return result;
  }

  async register(registerDto: RegisterBodyDto) {
    const existingUser = await this.userRepository.findByEmail(
      registerDto.email,
    );
    if (existingUser) {
      throw AuthErrors.userAlreadyExists(registerDto.email);
    }

    // if (registerDto.username) {
    //   const existingUsername = await this.userRepository.findByUsername(registerDto.username);
    //   if (existingUsername) {
    //     throw AuthErrors.usernameAlreadyTaken(registerDto.username);
    //   }
    // }

    const hashedPassword = await bcrypt.hash(registerDto.password, 10);
    const user = this.userRepository.create({
      ...registerDto,
      password: hashedPassword,
      role: USER_ROLE.USER,
      status: USER_STATUS.ACTIVE,
      name: registerDto.email.split('@')[0],
    });
    await this.userRepository.save(user);

    await this.redis.del(accessTokenPayloadExpiredKey(user.id)); // clear cache

    return {
      message: 'User registered successfully',
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
      },
    };
  }

  async changePassword(
    changePasswordDto: ChangePasswordBodyDto,
    _user: UserForRequest,
  ) {
    const user = await this.userRepository.findOne({
      where: { id: _user.id },
      select: { id: true, password: true },
    });
    if (!user) {
      throw AuthErrors.userNotFound(_user.id);
    }
    const isPasswordValid = await bcrypt.compare(
      changePasswordDto.currentPassword,
      user.password,
    );
    if (!isPasswordValid) {
      throw AuthErrors.passwordMismatch();
    }
    const hashedPassword = await bcrypt.hash(changePasswordDto.newPassword, 10);
    await this.userRepository.update(user.id, { password: hashedPassword });

    return { message: 'Password changed successfully' };
  }

  async refresh(refreshTokenDto: RefreshTokenBodyDto) {
    try {
      const decoded = this.jwtService.verify<RefreshTokenPayload>(
        refreshTokenDto.refreshToken,
        { secret: this.REFRESH_TOKEN_SECRET, ignoreExpiration: false },
      );
      const user = await this.userRepository.findOne({
        where: { id: decoded.id },
      });
      if (!user) {
        throw AuthErrors.userNotFound(decoded.id);
      }
      const session = await this.sessionRepository.findOne({
        where: { id: decoded.sessionId, isActive: true },
      });
      if (!session) {
        throw AuthErrors.sessionInvalid(decoded.sessionId);
      }
      // TODO: Detect new device
      const isRefreshTokenValid = await bcrypt.compare(
        refreshTokenDto.refreshToken.split('.')[2], // signature
        session.refreshTokenHash,
      );
      if (!isRefreshTokenValid) {
        this.logger.warn(
          `Replay attack detected for user ${user.id} and session ${decoded.sessionId}`,
        );
        await this.sessionRepository.deactivateAllUserSessions(user.id);
        throw AuthErrors.replayRefreshToken(decoded.sessionId);
      }

      const result = await this.generateTokens(user, session);
      await this.redis.del(accessTokenPayloadExpiredKey(user.id)); // clear cache

      return result;
    } catch (error) {
      if (error instanceof JsonWebTokenError) {
        throw AuthErrors.invalidRefreshToken();
      }
      throw error;
    }
  }

  private async generateTokens(user: UserEntity, session: SessionEntity) {
    const accessTokenPayload: JwtPayload = {
      id: user.id,
      email: user.email,
      role: user.role,
      name: user.name,
      avatar: user.avatar,
    };
    const accessToken = this.jwtService.sign(accessTokenPayload, {
      secret: this.ACCESS_TOKEN_SECRET,
      expiresIn: `${this.ACCESS_TOKEN_EXPIRATION_TIME_IN_SECONDS}s`,
    });

    const refreshTokenPayload: RefreshTokenPayload = {
      id: user.id,
      sessionId: session.id,
    };
    const refreshToken = this.jwtService.sign(refreshTokenPayload, {
      secret: this.REFRESH_TOKEN_SECRET,
      expiresIn: `${this.REFRESH_TOKEN_EXPIRATION_TIME_IN_SECONDS}s`,
    });
    session.lastActive = new Date();
    // bcrypt only uses the first 72 bytes of the input string.
    // so we need to use the signature of the refresh token
    session.refreshTokenHash = await bcrypt.hash(
      refreshToken.split('.')[2],
      10,
    );
    await this.sessionRepository.save(session);

    return {
      accessToken,
      refreshToken,
      profile: accessTokenPayload,
      accessTokenExpiresIn: this.ACCESS_TOKEN_EXPIRATION_TIME_IN_SECONDS,
      refreshTokenExpiresIn: this.REFRESH_TOKEN_EXPIRATION_TIME_IN_SECONDS,
    };
  }
}
