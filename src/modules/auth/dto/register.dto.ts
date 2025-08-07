import { ApiProperty } from '@nestjs/swagger';
import {
  IsEmail,
  IsString,
  MinLength,
  MaxLength,
  Matches,
} from 'class-validator';

// Request DTOs
export class RegisterBodyDto {
  @ApiProperty({
    description: 'User email address',
    example: 'john.doe@example.com',
    format: 'email',
  })
  @IsEmail()
  email: string;

  @ApiProperty({
    description: 'User password',
    example: 'Password123!',
    minLength: 8,
    maxLength: 128,
  })
  @IsString()
  @MinLength(8)
  @MaxLength(128)
  @Matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/, {
    message:
      'Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character',
  })
  password: string;

  // @ApiProperty({
  //   description: 'User full name',
  //   example: 'John Doe',
  //   minLength: 2,
  //   maxLength: 100
  // })
  // @IsString()
  // @MinLength(2)
  // @MaxLength(100)
  // name: string;

  // @ApiProperty({
  //   description: 'Username (optional)',
  //   example: 'johndoe',
  //   required: false,
  //   minLength: 3,
  //   maxLength: 20
  // })
  // @IsOptional()
  // @IsString()
  // @MinLength(3)
  // @MaxLength(20)
  // @Matches(/^[a-zA-Z0-9_]+$/, {
  //   message: 'Username can only contain letters, numbers, and underscores'
  // })
  // username?: string;
}

// Response DTOs
export class RegisterResponseDto {
  @ApiProperty({
    description: 'Session ID',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  sessionId: string;

  @ApiProperty({
    description: 'Access token for API authentication',
    example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
  })
  accessToken: string;

  @ApiProperty({
    description: 'Refresh token for getting new access tokens',
    example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
  })
  refreshToken: string;
}
