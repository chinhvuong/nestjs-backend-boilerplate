import { Process, Processor } from '@nestjs/bull';
import { Logger } from '@nestjs/common';
import { Job } from 'bull';
import { NotificationJobData } from '../types';

@Processor('notification')
export class NotificationProcessor {
  private readonly logger = new Logger(NotificationProcessor.name);

  @Process('send-notification')
  async handleSendNotification(job: Job<NotificationJobData>) {
    this.logger.log(`Processing notification job ${job.id}`);
    this.logger.log(
      `Sending ${job.data.type} notification to user: ${job.data.userId}`,
    );

    try {
      await this.sendNotification(job.data);

      this.logger.log(`Notification job ${job.id} completed successfully`);
      return { success: true, notificationId: `notification_${job.id}` };
    } catch (error) {
      this.logger.error(
        `Notification job ${job.id} failed: ${(error as Error).message}`,
      );
      throw error;
    }
  }

  private async sendNotification(data: NotificationJobData): Promise<void> {
    // Simulate notification sending delay
    await new Promise((resolve) => setTimeout(resolve, 500));

    switch (data.type) {
      case 'email':
        this.sendEmailNotification(data);
        break;
      case 'push':
        this.sendPushNotification(data);
        break;
      case 'sms':
        this.sendSmsNotification(data);
        break;
      default:
        throw new Error(`Unsupported notification type: ${String(data.type)}`);
    }
  }

  private sendEmailNotification(data: NotificationJobData): void {
    this.logger.log(
      `Email notification sent to user ${data.userId}: ${data.title}`,
    );
  }

  private sendPushNotification(data: NotificationJobData): void {
    this.logger.log(
      `Push notification sent to user ${data.userId}: ${data.title}`,
    );
  }

  private sendSmsNotification(data: NotificationJobData): void {
    this.logger.log(
      `SMS notification sent to user ${data.userId}: ${data.title}`,
    );
  }
}
