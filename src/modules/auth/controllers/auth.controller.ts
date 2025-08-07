import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiBody,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { Request } from 'express';

import { AuthService } from '@/modules/auth/services/auth.service';
import {
  ChangePasswordBodyDto,
  ChangePasswordResponseDto,
} from '@/modules/auth/dto/change-password.dto';
import {
  RefreshTokenBodyDto,
  RefreshTokenResponseDto,
} from '@/modules/auth/dto/refresh-token.dto';
import { JwtAuthGuard } from '@/modules/auth/guards/jwt-auth.guard';
import { RequestWithUser } from '@/modules/auth/types';
import { LoginBodyDto, LoginResponseDto } from '@/modules/auth/dto/login.dto';
import {
  RegisterBodyDto,
  RegisterResponseDto,
} from '@/modules/auth/dto/register.dto';

@ApiTags('Authentication')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @ApiOperation({ summary: 'Signin' })
  @ApiBody({ type: LoginBodyDto })
  @ApiResponse({
    status: 200,
    description: 'Signin successfully',
    type: LoginResponseDto,
  })
  @Post('login')
  @HttpCode(HttpStatus.OK)
  async login(@Body() loginDto: LoginBodyDto, @Req() req: Request) {
    return this.authService.login(loginDto, {
      userAgent: req.headers['user-agent'] as string,
      ip: (req.headers['x-forwarded-for'] ||
        req.headers['x-real-ip'] ||
        req.ip) as string,
      deviceId: req.headers['device-id'] as string,
      fingerprint: req.headers['fingerprint'] as string,
    });
  }

  @ApiOperation({ summary: 'Register new account' })
  @ApiBody({ type: RegisterBodyDto })
  @ApiResponse({
    status: 201,
    description: 'Register successfully',
    type: RegisterResponseDto,
  })
  @Post('register')
  async register(@Body() createUserDto: RegisterBodyDto) {
    return this.authService.register(createUserDto);
  }

  @ApiBearerAuth()
  @ApiOperation({ summary: 'Change password' })
  @ApiBody({ type: ChangePasswordBodyDto })
  @ApiResponse({
    status: 200,
    description: 'Password changed successfully',
    type: ChangePasswordResponseDto,
  })
  @Post('change-password')
  @UseGuards(JwtAuthGuard)
  async changePassword(
    @Body() changePasswordDto: ChangePasswordBodyDto,
    @Req() req: RequestWithUser,
  ) {
    return this.authService.changePassword(changePasswordDto, req.user);
  }

  @ApiOperation({ summary: 'Refresh access token' })
  @ApiBody({ type: RefreshTokenBodyDto })
  @ApiResponse({
    status: 200,
    description: 'Token refreshed successfully',
    type: RefreshTokenResponseDto,
  })
  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  async refresh(@Body() refreshTokenDto: RefreshTokenBodyDto) {
    return this.authService.refresh(refreshTokenDto);
  }
}
