import { Injectable } from '@nestjs/common';
import { AbstractService } from '@/shared/base/abstract.service';
import { UserEntity, USER_ROLE, USER_STATUS } from '@/modules/users/types';
import { UserRepository } from '@/modules/repositories/repositories/user.repository';
import {
  CreateUserBodyDto,
  CreateUserResponseDto,
} from '../dto/create-user.dto';
import { UserErrors } from '../errors/user.errors';
import * as bcrypt from 'bcrypt';
import { plainToInstance } from 'class-transformer';

@Injectable()
export class UsersService extends AbstractService<UserEntity> {
  constructor(private readonly userRepository: UserRepository) {
    super(userRepository);
  }

  async createUser(
    createUserDto: CreateUserBodyDto,
  ): Promise<CreateUserResponseDto> {
    // Check if user already exists
    const existingUser = await this.userRepository.findByEmail(
      createUserDto.email,
    );
    if (existingUser) {
      throw UserErrors.alreadyExists(createUserDto.email);
    }

    if (createUserDto.username) {
      const existingUsername = await this.userRepository.findByUsername(
        createUserDto.username,
      );
      if (existingUsername) {
        throw UserErrors.usernameTaken(createUserDto.username);
      }
    }

    const user = await this.userRepository.save({
      ...createUserDto,
      name: createUserDto.name || createUserDto.email.split('@')[0],
      password: await bcrypt.hash(createUserDto.password, 10),
      role: createUserDto.role || USER_ROLE.USER,
      status: USER_STATUS.ACTIVE,
    });
    return plainToInstance(CreateUserResponseDto, user);
  }

  async findByEmail(email: string): Promise<UserEntity | null> {
    return this.userRepository.findByEmail(email);
  }

  async findByUsername(username: string): Promise<UserEntity | null> {
    return this.userRepository.findByUsername(username);
  }

  async findActiveUsers(): Promise<UserEntity[]> {
    return this.userRepository.findActiveUsers();
  }

  async findUsersWithPagination(
    page: number = 1,
    limit: number = 10,
  ): Promise<[UserEntity[], number]> {
    return this.userRepository.findUsersWithPagination(page, limit);
  }

  async searchUsers(searchTerm: string): Promise<UserEntity[]> {
    return this.userRepository.searchUsers(searchTerm);
  }

  async updateUserStatus(id: string, status: USER_STATUS): Promise<void> {
    await this.userRepository.updateUserStatus(id, status);
  }

  async updateUserRole(id: string, role: USER_ROLE): Promise<void> {
    await this.userRepository.updateUserRole(id, role);
  }

  async updateUserAvatar(id: string, avatar: string): Promise<void> {
    await this.userRepository.updateUserAvatar(id, avatar);
  }

  async updateUserPassword(id: string, password: string): Promise<void> {
    await this.userRepository.updateUserPassword(id, password);
  }
}
