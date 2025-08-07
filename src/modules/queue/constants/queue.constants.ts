// Queue Names - All queue names used in the application
export const QUEUE_NAMES = {
  EMAIL: 'email',
  NOTIFICATION: 'notification',
  DATA_PROCESSING: 'data-processing',
  FILE_PROCESSING: 'file-processing',
} as const;

// Queue Processor Names - All processor names for each queue
export const QUEUE_PROCESSORS = {
  [QUEUE_NAMES.EMAIL]: {
    SEND_EMAIL: 'send-email',
  },
  [QUEUE_NAMES.NOTIFICATION]: {
    SEND_NOTIFICATION: 'send-notification',
  },
  [QUEUE_NAMES.DATA_PROCESSING]: {
    PROCESS_DATA: 'process-data',
  },
  [QUEUE_NAMES.FILE_PROCESSING]: {
    PROCESS_FILE: 'process-file',
  },
} as const;

// Queue Priorities
export const QUEUE_PRIORITIES = {
  HIGH: 1,
  NORMAL: 2,
  LOW: 3,
  BULK: 4,
} as const;

// Queue Default Options
export const QUEUE_DEFAULT_OPTIONS = {
  [QUEUE_NAMES.EMAIL]: {
    priority: QUEUE_PRIORITIES.HIGH,
    attempts: 3,
    backoff: {
      type: 'exponential' as const,
      delay: 2000,
    },
  },
  [QUEUE_NAMES.NOTIFICATION]: {
    priority: QUEUE_PRIORITIES.NORMAL,
    attempts: 3,
    backoff: {
      type: 'exponential' as const,
      delay: 2000,
    },
  },
  [QUEUE_NAMES.DATA_PROCESSING]: {
    priority: QUEUE_PRIORITIES.LOW,
    attempts: 2,
    backoff: {
      type: 'fixed' as const,
      delay: 5000,
    },
  },
  [QUEUE_NAMES.FILE_PROCESSING]: {
    priority: QUEUE_PRIORITIES.LOW,
    attempts: 2,
    backoff: {
      type: 'fixed' as const,
      delay: 10000,
    },
  },
} as const;

// Type helpers
export type QueueName = (typeof QUEUE_NAMES)[keyof typeof QUEUE_NAMES];
export type QueueProcessorName<T extends QueueName> =
  (typeof QUEUE_PROCESSORS)[T][keyof (typeof QUEUE_PROCESSORS)[T]];
