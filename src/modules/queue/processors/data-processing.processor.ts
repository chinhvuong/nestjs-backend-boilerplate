import { Process, Processor } from '@nestjs/bull';
import { Logger } from '@nestjs/common';
import { Job } from 'bull';
import { DataProcessingJobData } from '../types';

@Processor('data-processing')
export class DataProcessingProcessor {
  private readonly logger = new Logger(DataProcessingProcessor.name);

  @Process('process-data')
  async handleProcessData(job: Job<DataProcessingJobData>) {
    this.logger.log(`Processing data job ${job.id}`);
    this.logger.log(
      `Processing ${job.data.data.length} items with operation: ${job.data.operation}`,
    );

    try {
      const result = await this.processData(job.data);

      this.logger.log(`Data processing job ${job.id} completed successfully`);
      return { success: true, result };
    } catch (error) {
      this.logger.error(
        `Data processing job ${job.id} failed: ${(error as Error).message}`,
      );
      throw error;
    }
  }

  private async processData(data: DataProcessingJobData): Promise<unknown> {
    // Simulate data processing delay
    await new Promise((resolve) => setTimeout(resolve, 2000));

    switch (data.operation) {
      case 'transform':
        return this.transformData(data.data);
      case 'validate':
        return this.validateData(data.data);
      case 'export':
        return this.exportData(data.data, data.options);
      default:
        throw new Error(`Unsupported operation: ${String(data.operation)}`);
    }
  }

  private transformData(data: unknown[]): unknown {
    this.logger.log(`Transforming ${data.length} items`);
    // Simulate data transformation
    return data.map((item) => ({
      ...(item as Record<string, unknown>),
      transformed: true,
      timestamp: new Date().toISOString(),
    }));
  }

  private validateData(data: unknown[]): unknown {
    this.logger.log(`Validating ${data.length} items`);
    // Simulate data validation
    const validItems = data.filter((item) => item && typeof item === 'object');
    const invalidItems = data.filter(
      (item) => !item || typeof item !== 'object',
    );

    return {
      valid: validItems,
      invalid: invalidItems,
      total: data.length,
      validCount: validItems.length,
      invalidCount: invalidItems.length,
    };
  }

  private exportData(
    data: unknown[],
    options?: Record<string, unknown>,
  ): unknown {
    this.logger.log(`Exporting ${data.length} items`);
    // Simulate data export
    return {
      exported: data.length,
      format: (options?.format as string) || 'json',
      timestamp: new Date().toISOString(),
      downloadUrl: `/exports/export_${String(Date.now())}.json`,
    };
  }
}
