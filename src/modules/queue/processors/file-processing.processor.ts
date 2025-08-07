import { Process, Processor } from '@nestjs/bull';
import { Logger } from '@nestjs/common';
import { Job } from 'bull';
import { FileProcessingJobData } from '../types';

@Processor('file-processing')
export class FileProcessingProcessor {
  private readonly logger = new Logger(FileProcessingProcessor.name);

  @Process('process-file')
  async handleProcessFile(job: Job<FileProcessingJobData>) {
    this.logger.log(`Processing file job ${job.id}`);
    this.logger.log(
      `Processing file: ${job.data.filePath} with operation: ${job.data.operation}`,
    );

    try {
      const result = await this.processFile(job.data);

      this.logger.log(`File processing job ${job.id} completed successfully`);
      return { success: true, result };
    } catch (error) {
      this.logger.error(
        `File processing job ${job.id} failed: ${(error as Error).message}`,
      );
      throw error;
    }
  }

  private async processFile(data: FileProcessingJobData): Promise<unknown> {
    await new Promise((resolve) => setTimeout(resolve, 3000));

    switch (data.operation) {
      case 'compress':
        return this.compressFile(data.filePath, data.options);
      case 'convert':
        return this.convertFile(data.filePath, data.options);
      case 'resize':
        return this.resizeFile(data.filePath, data.options);
      default:
        throw new Error(`Unsupported operation: ${String(data.operation)}`);
    }
  }

  private compressFile(
    filePath: string,
    options?: Record<string, unknown>,
  ): unknown {
    this.logger.log(`Compressing file: ${filePath}`);
    const quality = (options?.quality as number) || 80;
    const outputPath = filePath.replace(/\.[^/.]+$/, '_compressed.jpg');

    return {
      originalPath: filePath,
      compressedPath: outputPath,
      quality,
      sizeReduction: '60%',
      timestamp: new Date().toISOString(),
    };
  }

  private convertFile(
    filePath: string,
    options?: Record<string, unknown>,
  ): unknown {
    this.logger.log(`Converting file: ${filePath}`);
    // Simulate file conversion
    const targetFormat = (options?.format as string) || 'png';
    const outputPath = filePath.replace(
      /\.[^/.]+$/,
      `.${String(targetFormat)}`,
    );

    return {
      originalPath: filePath,
      convertedPath: outputPath,
      originalFormat: filePath.split('.').pop(),
      targetFormat,
      timestamp: new Date().toISOString(),
    };
  }

  private resizeFile(
    filePath: string,
    options?: Record<string, unknown>,
  ): unknown {
    this.logger.log(`Resizing file: ${filePath}`);
    // Simulate file resizing
    const width = (options?.width as number) || 800;
    const height = (options?.height as number) || 600;
    const outputPath = filePath.replace(/\.[^/.]+$/, '_resized.jpg');

    return {
      originalPath: filePath,
      resizedPath: outputPath,
      originalDimensions: { width: 1920, height: 1080 },
      newDimensions: { width, height },
      timestamp: new Date().toISOString(),
    };
  }
}
