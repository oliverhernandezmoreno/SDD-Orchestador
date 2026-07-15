import {
  Inject,
  Injectable,
  Logger,
  OnApplicationBootstrap,
  OnApplicationShutdown,
} from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { OUTBOX_REPOSITORY, OutboxRepository } from '../../application/ports/repositories.port';

@Injectable()
export class OutboxDispatcherService implements OnApplicationBootstrap, OnApplicationShutdown {
  private readonly logger = new Logger(OutboxDispatcherService.name);
  private timer?: NodeJS.Timeout;
  private running = false;

  public constructor(
    @Inject(OUTBOX_REPOSITORY) private readonly outbox: OutboxRepository,
    @InjectQueue('sdd-story-processing') private readonly queue: Queue,
  ) {}

  public onApplicationBootstrap(): void {
    this.timer = setInterval(() => void this.dispatchPending(), 5_000);
    this.timer.unref();
    void this.dispatchPending();
  }

  public onApplicationShutdown(): void {
    if (this.timer) clearInterval(this.timer);
  }

  public async dispatchPending(): Promise<number> {
    if (this.running) return 0;
    this.running = true;
    let dispatched = 0;
    try {
      const events = await this.outbox.claimPending(20);
      for (const event of events) {
        try {
          const eventId = event.payload.eventId;
          if (!eventId) throw new Error('InvalidOutboxPayload');
          await this.queue.add('generate-specification', event.payload, {
            jobId: `jira-${eventId.replace(/[^a-zA-Z0-9_-]/g, '-')}`,
            attempts: 3,
            backoff: { type: 'exponential', delay: 5_000 },
            removeOnComplete: 1_000,
            removeOnFail: 5_000,
          });
          await this.outbox.markProcessed(event.id);
          dispatched += 1;
        } catch (error: unknown) {
          const message = error instanceof Error ? error.name : 'UnknownError';
          await this.outbox.markPending(
            event.id,
            message,
            Math.min(60_000, 1_000 * 2 ** event.attempts),
          );
          this.logger.warn({
            event: 'outbox.dispatch.failed',
            outboxId: event.id,
            errorCode: message,
          });
        }
      }
      return dispatched;
    } finally {
      this.running = false;
    }
  }
}
