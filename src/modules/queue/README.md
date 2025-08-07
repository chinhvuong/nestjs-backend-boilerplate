# Queue Module

## 🎯 **Purpose**

The Queue Module is responsible for managing all background job processing in the application. It provides a centralized way to register queues, processors, and producers with strict TypeScript typing to prevent runtime errors.

## 🏗️ **Architecture**

```
queue/
├── constants/           # Queue names, processors, and configuration
├── controllers/         # REST API endpoints for queue management
├── services/           # Queue service and producers
├── processors/         # Job processors for each queue
├── types/              # TypeScript interfaces and types
├── dto/                # API request/response DTOs
├── errors/             # Queue-specific error classes
└── README.md           # This file
```

## 🔧 **Key Components**

### **1. Queue Constants** (`constants/queue.constants.ts`)
- Defines all queue names
- Defines all processor names
- Defines queue priorities and default options
- Provides TypeScript type safety

### **2. Queue Producers** (`services/queue-producers.service.ts`)
- Controls the type of payload pushed to queues
- Prevents adding jobs with wrong types
- Provides default job options for each queue
- Handles bulk job operations

### **3. Queue Service** (`services/queue.service.ts`)
- High-level interface for other modules
- Delegates to producers for type-safe job creation
- Provides queue management operations

### **4. Job Processors** (`processors/`)
- Handle actual job processing
- One processor per queue type
- Implement business logic for each job type

## 📋 **Available Queues**

| Queue Name | Purpose | Priority | Default Attempts |
|------------|---------|----------|------------------|
| `email` | Send emails | High (1) | 3 |
| `notification` | Send notifications | Normal (2) | 3 |
| `data-processing` | Process data | Low (3) | 2 |
| `file-processing` | Process files | Low (4) | 2 |

## 🚀 **Usage Examples**

### **Adding Jobs to Queues**

```typescript
// In any service
import { QueueService } from '../queue/services/queue.service';
import { EmailJobData } from '../queue/types/queue.types';

@Injectable()
export class EmailService {
  constructor(private readonly queueService: QueueService) {}

  async sendWelcomeEmail(userEmail: string, userName: string) {
    const emailJob: EmailJobData = {
      id: `email-${Date.now()}`,
      timestamp: new Date(),
      to: userEmail,
      subject: 'Welcome!',
      template: 'welcome',
      context: { name: userName }
    };

    await this.queueService.addEmailJob(emailJob);
  }
}
```

### **Using Queue Producers Directly**

```typescript
// For more control over job options
import { QueueProducersService } from '../queue/services/queue-producers.service';

@Injectable()
export class NotificationService {
  constructor(private readonly queueProducers: QueueProducersService) {}

  async sendUrgentNotification(userId: string, message: string) {
    const notificationJob: NotificationJobData = {
      id: `notif-${Date.now()}`,
      timestamp: new Date(),
      userId,
      type: 'push',
      title: 'Urgent Message',
      message
    };

    await this.queueProducers.addNotificationJob(notificationJob, {
      priority: 1, // High priority
      delay: 0,    // Send immediately
    });
  }
}
```

## 📝 **How to Add a New Queue**

### **1. Add Queue Constants**

```typescript
// constants/queue.constants.ts
export const QUEUE_NAMES = {
  EMAIL: 'email',
  NOTIFICATION: 'notification',
  NEW_QUEUE: 'new-queue', // <- Add here
} as const;

export const QUEUE_PROCESSORS = {
  [QUEUE_NAMES.EMAIL]: {
    SEND_EMAIL: 'send-email',
  },
  [QUEUE_NAMES.NEW_QUEUE]: {
    PROCESS_NEW_JOB: 'process-new-job', // <- Add here
  },
} as const;

export const QUEUE_DEFAULT_OPTIONS = {
  [QUEUE_NAMES.NEW_QUEUE]: {
    priority: QUEUE_PRIORITIES.NORMAL,
    attempts: 3,
    backoff: {
      type: 'exponential' as const,
      delay: 2000,
    },
  }, // <- Add here
} as const;
```

### **2. Add Job Types**

```typescript
// types/queue.types.ts
export interface NewJobData extends BaseJobData {
  // Define your job data structure
  data: any;
  options?: Record<string, any>;
}

export type JobData = 
  | EmailJobData 
  | NotificationJobData 
  | NewJobData; // <- Add here
```

### **3. Add Producer Methods**

```typescript
// services/queue-producers.service.ts
@Injectable()
export class QueueProducersService {
  constructor(
    @InjectQueue(QUEUE_NAMES.NEW_QUEUE) private readonly newQueue: Queue<NewJobData>,
  ) {}

  async addNewJob(data: NewJobData, options?: JobOptions): Promise<Job<NewJobData>> {
    this.logger.log(`Adding new job: ${data.id}`);
    const jobOptions = { ...QUEUE_DEFAULT_OPTIONS[QUEUE_NAMES.NEW_QUEUE], ...options };
    return this.newQueue.add(QUEUE_PROCESSORS[QUEUE_NAMES.NEW_QUEUE].PROCESS_NEW_JOB, data, jobOptions);
  }
}
```

### **4. Add Service Methods**

```typescript
// services/queue.service.ts
@Injectable()
export class QueueService {
  async addNewJob(data: NewJobData, options?: JobOptions): Promise<Job<NewJobData>> {
    return this.queueProducers.addNewJob(data, options);
  }
}
```

### **5. Create Job Processor**

```typescript
// processors/new-queue.processor.ts
@Processor('new-queue')
export class NewQueueProcessor {
  @Process('process-new-job')
  async handleNewJob(job: Job<NewJobData>) {
    // Implement your job processing logic
    console.log('Processing new job:', job.data);
  }
}
```

### **6. Update Module**

```typescript
// queue.module.ts
@Module({
  imports: [
    BullModule.registerQueue({
      name: 'new-queue',
      defaultJobOptions: {
        priority: 2,
        attempts: 3,
        backoff: {
          type: 'exponential',
          delay: 2000,
        },
      },
    }),
  ],
  providers: [
    NewQueueProcessor, // <- Add here
  ],
})
export class QueueModule {}
```

## 🔍 **Queue Management**

### **API Endpoints**

- `GET /queue/status` - Get queue status
- `POST /queue/pause` - Pause a queue
- `POST /queue/resume` - Resume a queue
- `POST /queue/clean` - Clean completed/failed jobs

### **Programmatic Management**

```typescript
// Pause a queue
await queueService.pauseQueue('email');

// Resume a queue
await queueService.resumeQueue('email');

// Get queue status
const status = await queueService.getQueueStatus('email');
console.log(status); // { waiting: 5, active: 2, completed: 100, failed: 3, delayed: 1 }
```

## 🛡️ **Error Handling**

The module includes comprehensive error handling with specific error types:

```typescript
import { 
  QueueNotFoundError,
  JobNotFoundError,
  JobProcessingError 
} from './errors/queue.errors';

try {
  await queueService.addEmailJob(emailData);
} catch (error) {
  if (error instanceof QueueNotFoundError) {
    // Handle queue not found
  } else if (error instanceof JobProcessingError) {
    // Handle job processing error
  }
}
```

## 📊 **Monitoring**

### **Health Check**

```typescript
const healthStatus = await queueService.getHealthStatus();
console.log(healthStatus);
// {
//   email: { success: true, data: { waiting: 0, active: 0, completed: 100 } },
//   notification: { success: true, data: { waiting: 5, active: 2, completed: 50 } }
// }
```

### **Queue Metrics**

Each queue provides metrics for monitoring:
- Waiting jobs count
- Active jobs count
- Completed jobs count
- Failed jobs count
- Delayed jobs count

## 🎯 **Best Practices**

1. **Always use typed job data** - Never use `any` for job payloads
2. **Use constants** - Always use `QUEUE_NAMES` and `QUEUE_PROCESSORS` constants
3. **Handle errors gracefully** - Implement proper error handling in processors
4. **Monitor queue health** - Regularly check queue status and health
5. **Use appropriate priorities** - Set correct priorities for different job types
6. **Implement retry logic** - Configure appropriate retry attempts and backoff

## 🔄 **Circular Dependency Prevention**

The queue module is designed to prevent circular dependencies:

- **Producers** handle job creation with strict typing
- **Service** provides high-level interface
- **Constants** define all queue names and processors
- **Types** ensure compile-time safety

This allows other modules to use queues without creating circular dependencies.

---

**For more information, see the individual component files and the main application documentation.** 