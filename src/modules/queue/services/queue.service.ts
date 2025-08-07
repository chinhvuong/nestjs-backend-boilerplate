import { Injectable, Logger } from '@nestjs/common';
import { Job } from 'bull';
import { QueueProducersService } from './queue-producers.service';
import {
  JobOptions,
  QueueName,
  EmailJobData,
  NotificationJobData,
  DataProcessingJobData,
  FileProcessingJobData,
  QueueResult,
} from '../types';

@Injectable()
export class QueueService {
  private readonly logger = new Logger(QueueService.name);

  constructor(private readonly queueProducers: QueueProducersService) {}

  // Email Queue Methods
  async addEmailJob(
    data: EmailJobData,
    options?: JobOptions,
  ): Promise<Job<EmailJobData>> {
    return this.queueProducers.addEmailJob(data, options);
  }

  async addBulkEmailJob(
    jobs: EmailJobData[],
    options?: JobOptions,
  ): Promise<Job<EmailJobData>[]> {
    return this.queueProducers.addBulkEmailJobs(jobs, options);
  }

  // Notification Queue Methods
  async addNotificationJob(
    data: NotificationJobData,
    options?: JobOptions,
  ): Promise<Job<NotificationJobData>> {
    return this.queueProducers.addNotificationJob(data, options);
  }

  async addBulkNotificationJob(
    jobs: NotificationJobData[],
    options?: JobOptions,
  ): Promise<Job<NotificationJobData>[]> {
    return this.queueProducers.addBulkNotificationJobs(jobs, options);
  }

  // Data Processing Queue Methods
  async addDataProcessingJob(
    data: DataProcessingJobData,
    options?: JobOptions,
  ): Promise<Job<DataProcessingJobData>> {
    return this.queueProducers.addDataProcessingJob(data, options);
  }

  async addBulkDataProcessingJob(
    jobs: DataProcessingJobData[],
    options?: JobOptions,
  ): Promise<Job<DataProcessingJobData>[]> {
    return this.queueProducers.addBulkDataProcessingJobs(jobs, options);
  }

  // File Processing Queue Methods
  async addFileProcessingJob(
    data: FileProcessingJobData,
    options?: JobOptions,
  ): Promise<Job<FileProcessingJobData>> {
    return this.queueProducers.addFileProcessingJob(data, options);
  }

  async addBulkFileProcessingJob(
    jobs: FileProcessingJobData[],
    options?: JobOptions,
  ): Promise<Job<FileProcessingJobData>[]> {
    return this.queueProducers.addBulkFileProcessingJobs(jobs, options);
  }

  // Generic Queue Management Methods
  async getQueueStatus(queueName: QueueName) {
    return this.queueProducers.getQueueStatus(queueName);
  }

  async pauseQueue(queueName: QueueName): Promise<void> {
    return this.queueProducers.pauseQueue(queueName);
  }

  async resumeQueue(queueName: QueueName): Promise<void> {
    return this.queueProducers.resumeQueue(queueName);
  }

  async cleanQueue(
    queueName: QueueName,
    grace: number = 1000 * 60 * 60 * 24,
  ): Promise<void> {
    return this.queueProducers.cleanQueue(queueName, grace);
  }

  // Health Check
  async getHealthStatus(): Promise<Record<QueueName, QueueResult>> {
    const queues: QueueName[] = [
      'email',
      'notification',
      'data-processing',
      'file-processing',
    ];
    const results: Record<QueueName, QueueResult> = {} as Record<
      QueueName,
      QueueResult
    >;

    for (const queueName of queues) {
      try {
        const status = await this.getQueueStatus(queueName);
        results[queueName] = {
          success: true,
          data: status,
        };
      } catch (error) {
        results[queueName] = {
          success: false,
          error: (error as Error).message,
        };
      }
    }

    return results;
  }
}
