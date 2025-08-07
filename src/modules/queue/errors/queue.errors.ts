import { createErrorFactory } from '@/shared/errors/app-errors';

export const QueueErrors = createErrorFactory({
  queueNotFound: {
    code: 'QUEUE_NOT_FOUND',
    statusCode: 404,
    message: (queueName: string) => `Queue "${queueName}" not found`,
  },
  jobNotFound: {
    code: 'JOB_NOT_FOUND',
    statusCode: 404,
    message: (jobId: string) => `Job "${jobId}" not found`,
  },
  jobProcessingError: {
    code: 'JOB_PROCESSING_ERROR',
    statusCode: 500,
    message: (jobId: string, reason: string) =>
      `Job "${jobId}" processing failed: ${reason}`,
  },
});
