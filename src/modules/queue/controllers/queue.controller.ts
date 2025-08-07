import { Controller, Get, Post, Body, Query, UseGuards } from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { QueueService } from '@/modules/queue/services/queue.service';
import {
  QueueStatusQueryDto,
  QueueStatusResponseDto,
} from '@/modules/queue/dto/queue-status.dto';
import {
  QueueOperationBodyDto,
  QueueCleanBodyDto,
  QueueOperationResponseDto,
} from '@/modules/queue/dto/queue-operations.dto';
import { JwtAuthGuard } from '@/modules/auth/guards/jwt-auth.guard';
import { RolesGuard } from '@/modules/auth/guards/roles.guard';
import { Roles } from '@/modules/auth/decorators/roles.decorator';
import { USER_ROLE } from '@/modules/users/types';

@Controller('queue')
@ApiTags('Queue Management')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth()
export class QueueController {
  constructor(private readonly queueService: QueueService) {}

  @Get('status')
  @ApiOperation({ summary: 'Get queue status' })
  @ApiResponse({
    status: 200,
    description: 'Queue status retrieved successfully',
    type: QueueStatusResponseDto,
  })
  @Roles('admin')
  async getQueueStatus(
    @Query() query: QueueStatusQueryDto,
  ): Promise<QueueStatusResponseDto> {
    const { queueName } = query;

    if (queueName) {
      const status = await this.queueService.getQueueStatus(queueName);
      return {
        queues: [
          {
            name: queueName,
            ...status,
            status: 'active',
            lastActivity: new Date().toISOString(),
          },
        ],
        totalJobs:
          (status.waiting ?? 0) +
          (status.active ?? 0) +
          (status.completed ?? 0) +
          (status.failed ?? 0) +
          (status.delayed ?? 0),
        systemStatus: 'healthy',
        timestamp: new Date().toISOString(),
      };
    }

    const healthStatus = await this.queueService.getHealthStatus();
    const queues: Array<{
      name: string;
      waiting: number;
      active: number;
      completed: number;
      failed: number;
      delayed: number;
      status: 'active' | 'paused' | 'error';
      lastActivity: string;
    }> = Object.entries(healthStatus).map(([name, result]) => ({
      name,
      ...(result.success
        ? (result.data as {
            waiting: number;
            active: number;
            completed: number;
            failed: number;
            delayed: number;
          })
        : {
            waiting: 0,
            active: 0,
            completed: 0,
            failed: 0,
            delayed: 0,
          }),
      status: result.success ? 'active' : 'error',
      lastActivity: new Date().toISOString(),
    }));

    const totalJobs = queues.reduce(
      (sum, queue) =>
        sum +
        queue.waiting +
        queue.active +
        queue.completed +
        queue.failed +
        queue.delayed,
      0,
    );

    const systemStatus = queues.some((q) => q.status === 'error')
      ? 'error'
      : 'healthy';

    return {
      queues,
      totalJobs,
      systemStatus,
      timestamp: new Date().toISOString(),
    };
  }

  @Post('pause')
  @ApiOperation({ summary: 'Pause a queue' })
  @ApiResponse({
    status: 200,
    description: 'Queue paused successfully',
    type: QueueOperationResponseDto,
  })
  @Roles('admin')
  async pauseQueue(
    @Body() body: QueueOperationBodyDto,
  ): Promise<QueueOperationResponseDto> {
    await this.queueService.pauseQueue(body.queueName);
    return { message: `Queue ${body.queueName} paused successfully` };
  }

  @Post('resume')
  @ApiOperation({ summary: 'Resume a queue' })
  @ApiResponse({
    status: 200,
    description: 'Queue resumed successfully',
    type: QueueOperationResponseDto,
  })
  @Roles('admin')
  async resumeQueue(
    @Body() body: QueueOperationBodyDto,
  ): Promise<QueueOperationResponseDto> {
    await this.queueService.resumeQueue(body.queueName);
    return { message: `Queue ${body.queueName} resumed successfully` };
  }

  @Post('clean')
  @ApiOperation({ summary: 'Clean completed and failed jobs from a queue' })
  @ApiResponse({
    status: 200,
    description: 'Queue cleaned successfully',
    type: QueueOperationResponseDto,
  })
  @Roles(USER_ROLE.ADMIN)
  async cleanQueue(
    @Body() body: QueueCleanBodyDto,
  ): Promise<QueueOperationResponseDto> {
    await this.queueService.cleanQueue(body.queueName, body.grace);
    return { message: `Queue ${body.queueName} cleaned successfully` };
  }
}
