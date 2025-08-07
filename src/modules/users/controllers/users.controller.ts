import { Body, Controller, Get, Post, Req, UseGuards } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';

import { JwtAuthGuard } from '@/modules/auth/guards/jwt-auth.guard';
import { Roles } from '@/modules/auth/guards/roles.guard';
import { RequestWithUser } from '@/modules/auth/types';
import { USER_ROLE } from '@/modules/users/types';
import { UsersService } from '@/modules/users/services/users.service';

import {
  CreateUserBodyDto,
  CreateUserResponseDto,
} from '@/modules/users/dto/create-user.dto';
import { UserProfileDto } from '@/modules/users/dto/user-profile.dto';

@ApiTags('Users')
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get('me')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({
    summary: 'Get current user profile',
    description: 'Returns the profile of the currently authenticated user.',
  })
  @ApiResponse({
    status: 200,
    description: 'User profile retrieved successfully',
    type: UserProfileDto,
  })
  getProfile(@Req() req: RequestWithUser): UserProfileDto {
    return req.user as unknown as UserProfileDto;
  }

  @Post()
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Roles(USER_ROLE.ADMIN)
  @ApiOperation({
    summary: 'Create new user',
    description:
      'Create a new user account. Only admins can perform this action.',
  })
  @ApiResponse({
    status: 201,
    description: 'User created successfully',
    type: CreateUserResponseDto,
  })
  async createUser(
    @Body() createUserDto: CreateUserBodyDto,
  ): Promise<CreateUserResponseDto> {
    return await this.usersService.createUser(createUserDto);
  }
}
