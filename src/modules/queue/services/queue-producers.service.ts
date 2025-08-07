import { Injectable, Logger } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bull';
import { Queue, Job } from 'bull';
import {
  QUEUE_NAMES,
  QUEUE_PROCESSORS,
  QUEUE_DEFAULT_OPTIONS,
  QueueName,
} from '../constants/queue.constants';
import {
  EmailJobData,
  NotificationJobData,
  DataProcessingJobData,
  FileProcessingJobData,
  JobOptions,
} from '../types';

@Injectable()
export class QueueProducersService {
  private readonly logger = new Logger(QueueProducersService.name);

  constructor(
    @InjectQueue(QUEUE_NAMES.EMAIL)
    private readonly emailQueue: Queue<EmailJobData>,
    @InjectQueue(QUEUE_NAMES.NOTIFICATION)
    private readonly notificationQueue: Queue<NotificationJobData>,
    @InjectQueue(QUEUE_NAMES.DATA_PROCESSING)
    private readonly dataProcessingQueue: Queue<DataProcessingJobData>,
    @InjectQueue(QUEUE_NAMES.FILE_PROCESSING)
    private readonly fileProcessingQueue: Queue<FileProcessingJobData>,
  ) {}

  // Email Queue Producers
  async addEmailJob(
    data: EmailJobData,
    options?: JobOptions,
  ): Promise<Job<EmailJobData>> {
    this.logger.log(`Adding email job: ${data.id}`);
    const jobOptions = {
      ...QUEUE_DEFAULT_OPTIONS[QUEUE_NAMES.EMAIL],
      ...options,
    };
    return this.emailQueue.add(
      QUEUE_PROCESSORS[QUEUE_NAMES.EMAIL].SEND_EMAIL,
      data,
      jobOptions,
    );
  }

  async addBulkEmailJobs(
    jobs: EmailJobData[],
    options?: JobOptions,
  ): Promise<Job<EmailJobData>[]> {
    this.logger.log(`Adding ${jobs.length} bulk email jobs`);
    const jobOptions = {
      ...QUEUE_DEFAULT_OPTIONS[QUEUE_NAMES.EMAIL],
      ...options,
    };
    const queueJobs = jobs.map((job) => ({
      name: QUEUE_PROCESSORS[QUEUE_NAMES.EMAIL].SEND_EMAIL,
      data: job,
      opts: jobOptions,
    }));
    return this.emailQueue.addBulk(queueJobs);
  }

  // Notification Queue Producers
  async addNotificationJob(
    data: NotificationJobData,
    options?: JobOptions,
  ): Promise<Job<NotificationJobData>> {
    this.logger.log(`Adding notification job: ${data.id}`);
    const jobOptions = {
      ...QUEUE_DEFAULT_OPTIONS[QUEUE_NAMES.NOTIFICATION],
      ...options,
    };
    return this.notificationQueue.add(
      QUEUE_PROCESSORS[QUEUE_NAMES.NOTIFICATION].SEND_NOTIFICATION,
      data,
      jobOptions,
    );
  }

  async addBulkNotificationJobs(
    jobs: NotificationJobData[],
    options?: JobOptions,
  ): Promise<Job<NotificationJobData>[]> {
    this.logger.log(`Adding ${jobs.length} bulk notification jobs`);
    const jobOptions = {
      ...QUEUE_DEFAULT_OPTIONS[QUEUE_NAMES.NOTIFICATION],
      ...options,
    };
    const queueJobs = jobs.map((job) => ({
      name: QUEUE_PROCESSORS[QUEUE_NAMES.NOTIFICATION].SEND_NOTIFICATION,
      data: job,
      opts: jobOptions,
    }));
    return this.notificationQueue.addBulk(queueJobs);
  }

  // Data Processing Queue Producers
  async addDataProcessingJob(
    data: DataProcessingJobData,
    options?: JobOptions,
  ): Promise<Job<DataProcessingJobData>> {
    this.logger.log(`Adding data processing job: ${data.id}`);
    const jobOptions = {
      ...QUEUE_DEFAULT_OPTIONS[QUEUE_NAMES.DATA_PROCESSING],
      ...options,
    };
    return this.dataProcessingQueue.add(
      QUEUE_PROCESSORS[QUEUE_NAMES.DATA_PROCESSING].PROCESS_DATA,
      data,
      jobOptions,
    );
  }

  async addBulkDataProcessingJobs(
    jobs: DataProcessingJobData[],
    options?: JobOptions,
  ): Promise<Job<DataProcessingJobData>[]> {
    this.logger.log(`Adding ${jobs.length} bulk data processing jobs`);
    const jobOptions = {
      ...QUEUE_DEFAULT_OPTIONS[QUEUE_NAMES.DATA_PROCESSING],
      ...options,
    };
    const queueJobs = jobs.map((job) => ({
      name: QUEUE_PROCESSORS[QUEUE_NAMES.DATA_PROCESSING].PROCESS_DATA,
      data: job,
      opts: jobOptions,
    }));
    return this.dataProcessingQueue.addBulk(queueJobs);
  }

  // File Processing Queue Producers
  async addFileProcessingJob(
    data: FileProcessingJobData,
    options?: JobOptions,
  ): Promise<Job<FileProcessingJobData>> {
    this.logger.log(`Adding file processing job: ${data.id}`);
    const jobOptions = {
      ...QUEUE_DEFAULT_OPTIONS[QUEUE_NAMES.FILE_PROCESSING],
      ...options,
    };
    return this.fileProcessingQueue.add(
      QUEUE_PROCESSORS[QUEUE_NAMES.FILE_PROCESSING].PROCESS_FILE,
      data,
      jobOptions,
    );
  }

  async addBulkFileProcessingJobs(
    jobs: FileProcessingJobData[],
    options?: JobOptions,
  ): Promise<Job<FileProcessingJobData>[]> {
    this.logger.log(`Adding ${jobs.length} bulk file processing jobs`);
    const jobOptions = {
      ...QUEUE_DEFAULT_OPTIONS[QUEUE_NAMES.FILE_PROCESSING],
      ...options,
    };
    const queueJobs = jobs.map((job) => ({
      name: QUEUE_PROCESSORS[QUEUE_NAMES.FILE_PROCESSING].PROCESS_FILE,
      data: job,
      opts: jobOptions,
    }));
    return this.fileProcessingQueue.addBulk(queueJobs);
  }

  // Generic Queue Management
  private getQueueByName(queueName: QueueName): Queue<unknown> {
    switch (queueName) {
      case QUEUE_NAMES.EMAIL:
        return this.emailQueue;
      case QUEUE_NAMES.NOTIFICATION:
        return this.notificationQueue;
      case QUEUE_NAMES.DATA_PROCESSING:
        return this.dataProcessingQueue;
      case QUEUE_NAMES.FILE_PROCESSING:
        return this.fileProcessingQueue;
      default:
        throw new Error(`Unknown queue name: ${String(queueName)}`);
    }
  }

  // Queue Status Methods
  async getQueueStatus(queueName: QueueName) {
    const queue = this.getQueueByName(queueName);
    const [waiting, active, completed, failed, delayed] = await Promise.all([
      queue.getWaiting(),
      queue.getActive(),
      queue.getCompleted(),
      queue.getFailed(),
      queue.getDelayed(),
    ]);

    return {
      waiting: waiting.length,
      active: active.length,
      completed: completed.length,
      failed: failed.length,
      delayed: delayed.length,
    };
  }

  async pauseQueue(queueName: QueueName): Promise<void> {
    const queue = this.getQueueByName(queueName);
    await queue.pause();
    this.logger.log(`Queue ${queueName} paused`);
  }

  async resumeQueue(queueName: QueueName): Promise<void> {
    const queue = this.getQueueByName(queueName);
    await queue.resume();
    this.logger.log(`Queue ${queueName} resumed`);
  }

  async cleanQueue(
    queueName: QueueName,
    grace: number = 1000 * 60 * 60 * 24,
  ): Promise<void> {
    const queue = this.getQueueByName(queueName);
    await queue.clean(grace, 'completed');
    await queue.clean(grace, 'failed');
    this.logger.log(`Queue ${queueName} cleaned`);
  }
}
