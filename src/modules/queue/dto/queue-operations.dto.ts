import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsNumber, Min } from 'class-validator';
import { QueueName } from './queue-status.dto';

// Request DTOs
export class QueueOperationBodyDto {
  @ApiProperty({
    description: 'Queue name to perform operation on',
    enum: QueueName,
    example: QueueName.EMAIL,
  })
  @IsEnum(QueueName)
  queueName: QueueName;
}

export class QueueCleanBodyDto {
  @ApiProperty({
    description: 'Queue name to clean',
    enum: QueueName,
    example: QueueName.EMAIL,
  })
  @IsEnum(QueueName)
  queueName: QueueName;

  @ApiProperty({
    description: 'Grace period in seconds before cleaning jobs',
    example: 3600,
    required: false,
  })
  @IsOptional()
  @IsNumber()
  @Min(0)
  grace?: number;
}

// Response DTOs
export class QueueOperationResponseDto {
  @ApiProperty({
    description: 'Success message',
    example: 'Queue email paused successfully',
  })
  message: string;
}
