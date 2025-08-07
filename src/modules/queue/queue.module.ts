import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bull';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { QueueService } from './services/queue.service';
import { QueueProducersService } from './services/queue-producers.service';
import { QueueController } from './controllers/queue.controller';
import {
  QUEUE_NAMES,
  QUEUE_DEFAULT_OPTIONS,
} from './constants/queue.constants';
import { EmailProcessor } from './processors/email.processor';
import { NotificationProcessor } from './processors/notification.processor';
import { DataProcessingProcessor } from './processors/data-processing.processor';
import { FileProcessingProcessor } from './processors/file-processing.processor';

@Module({
  imports: [
    BullModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        redis: {
          host: configService.get('REDIS_HOST', 'localhost'),
          port: configService.get('REDIS_PORT', 6379),
          password: configService.get('REDIS_PASSWORD'),
        },
        defaultJobOptions: {
          removeOnComplete: 100,
          removeOnFail: 50,
          attempts: 3,
          backoff: {
            type: 'exponential',
            delay: 2000,
          },
        },
      }),
    }),
    BullModule.registerQueue(
      {
        name: QUEUE_NAMES.EMAIL,
        defaultJobOptions: QUEUE_DEFAULT_OPTIONS[QUEUE_NAMES.EMAIL],
      },
      {
        name: QUEUE_NAMES.NOTIFICATION,
        defaultJobOptions: QUEUE_DEFAULT_OPTIONS[QUEUE_NAMES.NOTIFICATION],
      },
      {
        name: QUEUE_NAMES.DATA_PROCESSING,
        defaultJobOptions: QUEUE_DEFAULT_OPTIONS[QUEUE_NAMES.DATA_PROCESSING],
      },
      {
        name: QUEUE_NAMES.FILE_PROCESSING,
        defaultJobOptions: QUEUE_DEFAULT_OPTIONS[QUEUE_NAMES.FILE_PROCESSING],
      },
    ),
  ],
  controllers: [QueueController],
  providers: [
    QueueService,
    QueueProducersService,
    EmailProcessor,
    NotificationProcessor,
    DataProcessingProcessor,
    FileProcessingProcessor,
  ],
  exports: [QueueService, QueueProducersService],
})
export class QueueModule {}
