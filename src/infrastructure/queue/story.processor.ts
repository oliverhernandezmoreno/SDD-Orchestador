import { OnWorkerEvent, Processor, WorkerHost } from '@nestjs/bullmq';
import { Inject, Logger } from '@nestjs/common';
import { Job, UnrecoverableError } from 'bullmq';
import {
  ProcessJiraStoryUseCase,
  ProcessStoryCommand,
} from '../../application/use-cases/process-jira-story.use-case';
import { AppError } from '../../shared/errors/app.error';
import {
  WEBHOOK_EVENT_REPOSITORY,
  WebhookEventRepository,
} from '../../application/ports/repositories.port';
import { sanitize } from '../../shared/security/sanitize';
@Processor('sdd-story-processing')
export class StoryProcessor extends WorkerHost {
  private readonly logger = new Logger(StoryProcessor.name);
  public constructor(
    @Inject(ProcessJiraStoryUseCase)
    private readonly processStory: ProcessJiraStoryUseCase,
    @Inject(WEBHOOK_EVENT_REPOSITORY) private readonly webhookEvents: WebhookEventRepository,
  ) {
    super();
  }
  public async process(job: Job<ProcessStoryCommand>): Promise<void> {
    this.logger.log({ event: 'job.started', jobId: job.id, ...job.data });
    try {
      await this.processStory.execute(job.data);
      await this.webhookEvents.markProcessed(job.data.eventId);
    } catch (error: unknown) {
      if (error instanceof AppError && !error.retriable) throw new UnrecoverableError(error.code);
      throw error;
    }
  }
  @OnWorkerEvent('completed') public completed(job: Job): void {
    this.logger.log({ event: 'job.completed', jobId: job.id });
  }
  @OnWorkerEvent('failed') public failed(job: Job | undefined, error: Error): void {
    this.logger.error(
      sanitize({
        event: 'job.failed',
        jobId: job?.id,
        issueKey: (job?.data as Partial<ProcessStoryCommand> | undefined)?.issueKey,
        executionId: undefined,
        errorName: error.name,
        errorMessage: error.message,
        errorStack: error.stack,
      }),
    );
  }
  @OnWorkerEvent('stalled') public stalled(jobId: string): void {
    this.logger.warn({ event: 'job.stalled', jobId });
  }
}
