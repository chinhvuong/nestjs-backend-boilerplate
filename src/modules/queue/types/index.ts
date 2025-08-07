export interface BaseJobData {
  id: string;
  timestamp: Date;
  userId?: string;
}

export interface EmailJobData extends BaseJobData {
  to: string;
  subject: string;
  template: string;
  context: Record<string, any>;
}

export interface NotificationJobData extends BaseJobData {
  userId: string;
  type: 'email' | 'push' | 'sms';
  title: string;
  message: string;
  data?: Record<string, any>;
}

export interface DataProcessingJobData extends BaseJobData {
  data: any[];
  operation: 'transform' | 'validate' | 'export';
  options?: Record<string, any>;
}

export interface FileProcessingJobData extends BaseJobData {
  filePath: string;
  operation: 'compress' | 'convert' | 'resize';
  options?: Record<string, any>;
}

export type JobData =
  | EmailJobData
  | NotificationJobData
  | DataProcessingJobData
  | FileProcessingJobData;

export interface JobOptions {
  priority?: number;
  delay?: number;
  attempts?: number;
  backoff?: {
    type: 'exponential' | 'fixed';
    delay: number;
  };
  removeOnComplete?: boolean | number;
  removeOnFail?: boolean | number;
}

export interface QueueConfig {
  name: string;
  concurrency?: number;
  defaultJobOptions?: JobOptions;
}

export type QueueName =
  | 'email'
  | 'notification'
  | 'data-processing'
  | 'file-processing';

export interface QueueJob<T extends JobData = JobData> {
  id: string;
  data: T;
  options?: JobOptions;
}

export interface QueueResult<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  duration?: number;
}
