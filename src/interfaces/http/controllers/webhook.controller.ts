import {
  BadRequestException,
  Controller,
  Headers,
  HttpCode,
  HttpStatus,
  Inject,
  PayloadTooLargeException,
  Post,
  RawBodyRequest,
  Req,
  UnsupportedMediaTypeException,
  HttpException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Request } from 'express';
import { randomUUID } from 'node:crypto';
import {
  WEBHOOK_EVENT_REPOSITORY,
  WebhookEventRepository,
} from '../../../application/ports/repositories.port';
import { WebhookAuthenticator } from '../../../shared/security/webhook-authenticator';
import { JiraWebhookSchema } from '../dto/jira-webhook.dto';
import { OutboxDispatcherService } from '../../../infrastructure/queue/outbox-dispatcher.service';
import { RedisRateLimiterService } from '../../../infrastructure/security/redis-rate-limiter.service';
@Controller('webhooks/jira')
export class WebhookController {
  public constructor(
    @Inject(WEBHOOK_EVENT_REPOSITORY) private readonly events: WebhookEventRepository,
    @Inject(OutboxDispatcherService) private readonly dispatcher: OutboxDispatcherService,
    @Inject(WebhookAuthenticator) private readonly authenticator: WebhookAuthenticator,
    @Inject(RedisRateLimiterService) private readonly rateLimiter: RedisRateLimiterService,
    @Inject(ConfigService) private readonly config: ConfigService,
  ) {}
  @Post()
  @HttpCode(HttpStatus.ACCEPTED)
  public async receive(
    @Req() request: RawBodyRequest<Request>,
    @Headers('content-type') contentType?: string,
    @Headers('x-sdd-timestamp') timestamp?: string,
    @Headers('x-sdd-signature') signature?: string,
    @Headers('authorization') authorization?: string,
    @Headers('x-correlation-id') suppliedCorrelation?: string,
  ): Promise<object> {
    if (contentType?.split(';', 1)[0]?.trim().toLowerCase() !== 'application/json')
      throw new UnsupportedMediaTypeException('Content-Type must be application/json');
    const rawBody = request.rawBody;
    if (!rawBody) throw new BadRequestException('Raw request body is unavailable');
    if (rawBody.byteLength > this.config.getOrThrow<number>('WEBHOOK_MAX_PAYLOAD_BYTES'))
      throw new PayloadTooLargeException('Webhook payload exceeds configured limit');
    const allowed = await this.rateLimiter.consume(
      'webhook',
      request.ip || 'unknown',
      this.config.getOrThrow<number>('WEBHOOK_RATE_LIMIT_MAX'),
      this.config.getOrThrow<number>('WEBHOOK_RATE_LIMIT_TTL_SECONDS'),
    );
    if (!allowed) throw new HttpException('Webhook rate limit exceeded', 429);
    this.authenticator.verify({ rawBody, timestamp, signature, authorization });
    const parsed = JiraWebhookSchema.safeParse(request.body);
    if (!parsed.success) throw new BadRequestException('Invalid webhook payload');
    const correlationId =
      suppliedCorrelation && /^[A-Za-z0-9._:-]{1,128}$/.test(suppliedCorrelation)
        ? suppliedCorrelation
        : randomUUID();
    const intake = await this.events.accept({
      externalEventId: parsed.data.eventId,
      issueKey: parsed.data.issueKey,
      projectKey: parsed.data.projectKey,
      payload: { ...parsed.data, correlationId },
      correlationId,
    });
    if (!intake.accepted)
      return { accepted: false, duplicate: true, eventId: parsed.data.eventId, correlationId };
    void this.dispatcher.dispatchPending();
    return { accepted: true, eventId: parsed.data.eventId, correlationId };
  }
}
