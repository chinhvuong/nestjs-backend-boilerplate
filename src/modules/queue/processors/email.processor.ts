import { Process, Processor } from '@nestjs/bull';
import { Logger } from '@nestjs/common';
import { Job } from 'bull';
import { EmailJobData } from '../types';

@Processor('email')
export class EmailProcessor {
  private readonly logger = new Logger(EmailProcessor.name);

  @Process('send-email')
  async handleSendEmail(job: Job<EmailJobData>) {
    this.logger.log(`Processing email job ${job.id}`);
    this.logger.log(`Sending email to: ${job.data.to}`);

    try {
      // Simulate email sending
      await this.sendEmail(job.data);

      this.logger.log(`Email job ${job.id} completed successfully`);
      return { success: true, messageId: `email_${job.id}` };
    } catch (error) {
      this.logger.error(
        `Email job ${job.id} failed: ${(error as Error).message}`,
      );
      throw error;
    }
  }

  private async sendEmail(data: EmailJobData): Promise<void> {
    // Simulate email sending delay
    await new Promise((resolve) => setTimeout(resolve, 1000));

    // Here you would integrate with your email service (SendGrid, AWS SES, etc.)
    this.logger.log(`Email sent to ${data.to} with subject: ${data.subject}`);
  }
}
