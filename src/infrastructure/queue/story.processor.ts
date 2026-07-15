import { OnWorkerEvent, Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { Job, UnrecoverableError } from 'bullmq';
import {
  ProcessJiraStoryUseCase,
  ProcessStoryCommand,
} from '../../application/use-cases/process-jira-story.use-case';
import { AppError } from '../../shared/errors/app.error';
@Processor('sdd-story-processing')
export class StoryProcessor extends WorkerHost {
  private readonly logger = new Logger(StoryProcessor.name);
  public constructor(private readonly processStory: ProcessJiraStoryUseCase) {
    super();
  }
  public async process(job: Job<ProcessStoryCommand>): Promise<void> {
    this.logger.log({ event: 'job.started', jobId: job.id, ...job.data });
    try {
      await this.processStory.execute(job.data);
    } catch (error: unknown) {
      if (error instanceof AppError && !error.retriable) throw new UnrecoverableError(error.code);
      throw error;
    }
  }
  @OnWorkerEvent('completed') public completed(job: Job): void {
    this.logger.log({ event: 'job.completed', jobId: job.id });
  }
  @OnWorkerEvent('failed') public failed(job: Job | undefined, error: Error): void {
    this.logger.error({ event: 'job.failed', jobId: job?.id, errorCode: error.name });
  }
  @OnWorkerEvent('stalled') public stalled(jobId: string): void {
    this.logger.warn({ event: 'job.stalled', jobId });
  }
}
