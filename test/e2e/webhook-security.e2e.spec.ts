import { Test } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { INestApplication } from '@nestjs/common';
import { createHmac } from 'node:crypto';
import { Server } from 'node:http';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  WEBHOOK_EVENT_REPOSITORY,
  WebhookEventInput,
  WebhookIntakeResult,
} from '../../src/application/ports/repositories.port';
import { WebhookController } from '../../src/interfaces/http/controllers/webhook.controller';
import { WebhookAuthenticator } from '../../src/shared/security/webhook-authenticator';
import { OutboxDispatcherService } from '../../src/infrastructure/queue/outbox-dispatcher.service';
import { RedisRateLimiterService } from '../../src/infrastructure/security/redis-rate-limiter.service';
import { AppErrorFilter } from '../../src/interfaces/http/filters/app-error.filter';

class MemoryIntake {
  public readonly events = new Set<string>();
  public accept(input: WebhookEventInput): Promise<WebhookIntakeResult> {
    if (this.events.has(input.externalEventId)) return Promise.resolve({ accepted: false });
    this.events.add(input.externalEventId);
    return Promise.resolve({ accepted: true, executionId: 'execution-1' });
  }
  public async markProcessed(): Promise<void> {}
}

describe('webhook HTTP security and replay', () => {
  const secret = 'webhook-secret-at-least-16';
  const intake = new MemoryIntake();
  let app: INestApplication;
  let rateAllowed = true;
  let dispatched = 0;
  beforeAll(async () => {
    const module = await Test.createTestingModule({
      controllers: [WebhookController],
      providers: [
        { provide: WEBHOOK_EVENT_REPOSITORY, useValue: intake },
        {
          provide: OutboxDispatcherService,
          useValue: {
            dispatchPending: () => {
              dispatched += 1;
              return Promise.resolve(1);
            },
          },
        },
        { provide: WebhookAuthenticator, useValue: new WebhookAuthenticator(secret, 'hmac', 300) },
        {
          provide: RedisRateLimiterService,
          useValue: { consume: () => Promise.resolve(rateAllowed) },
        },
        {
          provide: ConfigService,
          useValue: {
            getOrThrow: (key: string) =>
              ({
                WEBHOOK_MAX_PAYLOAD_BYTES: 1024,
                WEBHOOK_RATE_LIMIT_MAX: 10,
                WEBHOOK_RATE_LIMIT_TTL_SECONDS: 60,
              })[key],
          },
        },
      ],
    }).compile();
    app = module.createNestApplication({ rawBody: true });
    app.setGlobalPrefix('api/v1');
    app.useGlobalFilters(new AppErrorFilter());
    await app.listen(0, '127.0.0.1');
  });
  beforeEach(() => {
    intake.events.clear();
    rateAllowed = true;
    dispatched = 0;
  });
  afterAll(() => app.close());

  const payload = {
    eventId: 'event-1',
    issueId: '142',
    issueKey: 'SFA-142',
    projectKey: 'SFA',
    fromStatus: 'Backlog',
    toStatus: 'Ready for Spec',
    updatedAt: '2026-07-15T12:00:00.000Z',
  };
  const signed = (body: string) => {
    const timestamp = String(Math.floor(Date.now() / 1000));
    return {
      timestamp,
      signature: createHmac('sha256', secret).update(`${timestamp}.${body}`).digest('hex'),
    };
  };
  const httpServer = (): Server => app.getHttpServer() as Server;
  const send = (body: string, signature = signed(body)) =>
    request(httpServer())
      .post('/api/v1/webhooks/jira')
      .set('Content-Type', 'application/json')
      .set('X-SDD-Timestamp', signature.timestamp)
      .set('X-SDD-Signature', `sha256=${signature.signature}`)
      .send(body);

  it('SEC-WH-01/02 accepts a signature over the exact raw body', async () => {
    const body = JSON.stringify(payload);
    const response = await send(body).expect(202);
    expect(response.body as Record<string, unknown>).toMatchObject({
      accepted: true,
      eventId: 'event-1',
    });
    expect(dispatched).toBe(1);
  });
  it('SEC-WH-05/IDEM-01 returns deterministic duplicate response', async () => {
    const body = JSON.stringify(payload);
    await send(body).expect(202);
    const duplicate = await send(body).expect(202);
    expect(duplicate.body as Record<string, unknown>).toMatchObject({
      accepted: false,
      duplicate: true,
    });
    expect(intake.events.size).toBe(1);
  });
  it('SEC-WH-03 rejects invalid signature without persistence', async () => {
    const body = JSON.stringify(payload);
    await send(body, {
      timestamp: String(Math.floor(Date.now() / 1000)),
      signature: '00'.repeat(32),
    }).expect(401);
    expect(intake.events.size).toBe(0);
  });
  it('SEC-WH-07 rejects non-JSON content type', async () => {
    await request(httpServer())
      .post('/api/v1/webhooks/jira')
      .set('Content-Type', 'text/plain')
      .send('x')
      .expect(415);
  });
  it('SEC-WH-08 rejects oversized raw payload', async () => {
    const body = JSON.stringify({ ...payload, fromStatus: 'x'.repeat(2_000) });
    await send(body).expect(413);
  });
  it('SEC-WH-09 applies rate limiting', async () => {
    rateAllowed = false;
    await send(JSON.stringify(payload)).expect(429);
    expect(intake.events.size).toBe(0);
  });
  it('SEC-WH-11 replaces an invalid correlation ID', async () => {
    const body = JSON.stringify(payload);
    const auth = signed(body);
    const response = await request(httpServer())
      .post('/api/v1/webhooks/jira')
      .set('Content-Type', 'application/json')
      .set('X-SDD-Timestamp', auth.timestamp)
      .set('X-SDD-Signature', `sha256=${auth.signature}`)
      .set('X-Correlation-ID', 'bad correlation')
      .send(body)
      .expect(202);
    expect((response.body as Record<string, unknown>).correlationId).toMatch(/^[0-9a-f-]{36}$/);
  });
});
