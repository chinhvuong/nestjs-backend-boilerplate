import { ApiProperty } from '@nestjs/swagger';
import { IsOptional, IsEnum } from 'class-validator';

export enum QueueName {
  EMAIL = 'email',
  NOTIFICATION = 'notification',
  DATA_PROCESSING = 'data-processing',
  FILE_PROCESSING = 'file-processing',
}

// Request DTOs
export class QueueStatusQueryDto {
  @ApiProperty({
    description: 'Queue name to get status for',
    enum: QueueName,
    required: false,
  })
  @IsOptional()
  @IsEnum(QueueName)
  queueName?: QueueName;

  @ApiProperty({
    description: 'Include detailed job information',
    example: false,
    required: false,
  })
  @IsOptional()
  includeDetails?: boolean;
}

// Response DTOs
export class QueueStatusDto {
  @ApiProperty({
    description: 'Queue name',
    example: 'email',
  })
  name: string;

  @ApiProperty({
    description: 'Number of waiting jobs',
    example: 5,
  })
  waiting: number;

  @ApiProperty({
    description: 'Number of active jobs',
    example: 2,
  })
  active: number;

  @ApiProperty({
    description: 'Number of completed jobs',
    example: 100,
  })
  completed: number;

  @ApiProperty({
    description: 'Number of failed jobs',
    example: 3,
  })
  failed: number;

  @ApiProperty({
    description: 'Number of delayed jobs',
    example: 1,
  })
  delayed: number;

  @ApiProperty({
    description: 'Queue status',
    example: 'active',
  })
  status: 'active' | 'paused' | 'error';

  @ApiProperty({
    description: 'Last activity timestamp',
    example: '2024-01-01T00:00:00.000Z',
  })
  lastActivity: string;
}

export class QueueStatusResponseDto {
  @ApiProperty({
    description: 'Queue status information',
    type: [QueueStatusDto],
  })
  queues: QueueStatusDto[];

  @ApiProperty({
    description: 'Total jobs across all queues',
    example: 111,
  })
  totalJobs: number;

  @ApiProperty({
    description: 'Overall system status',
    example: 'healthy',
  })
  systemStatus: 'healthy' | 'warning' | 'error';

  @ApiProperty({
    description: 'Response timestamp',
    example: '2024-01-01T00:00:00.000Z',
  })
  timestamp: string;
}
