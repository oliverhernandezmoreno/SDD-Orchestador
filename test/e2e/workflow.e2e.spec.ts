import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { getQueueToken } from '@nestjs/bullmq';
import { PrismaClient } from '@prisma/client';
import { Queue } from 'bullmq';
import { Redis } from 'ioredis';
import { createHmac } from 'node:crypto';
import { Server } from 'node:http';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { GIT_REPOSITORY_PORT } from '../../src/application/ports/git-repository.port';
import { JIRA_PORT } from '../../src/application/ports/jira.port';
import { SPECIFICATION_GENERATOR_PORT } from '../../src/application/ports/specification-generator.port';
import { GitHubAdapter } from '../../src/infrastructure/github/github.adapter';
import { JiraAdapter } from '../../src/infrastructure/jira/jira.adapter';
import { LlmAdapter } from '../../src/infrastructure/llm/llm.adapter';
import { PrismaService } from '../../src/infrastructure/persistence/prisma.service';
import { AppErrorFilter } from '../../src/interfaces/http/filters/app-error.filter';
import { createValidationPipe } from '../../src/shared/http/create-validation-pipe';
import { MockHttpServer, RecordedRequest } from '../containers/mock-http-server';
import {
  preparePostgres,
  startPostgres,
  StartedPostgres,
} from '../containers/postgres-test-container';
import { startRedis, StartedRedis } from '../containers/redis-test-container';
import { validSpecification } from '../fixtures/specification';

type Mode = 'valid' | 'blocked' | 'duplicate' | 'retry';

describe('complete SDD workflow', () => {
  const webhookSecret = 'e2e-webhook-secret-at-least-16';
  const external = new MockHttpServer();
  let postgres: StartedPostgres | undefined;
  let redisContainer: StartedRedis | undefined;
  let app: INestApplication | undefined;
  let prisma: PrismaClient;
  let redis: Redis;
  let queue: Queue;
  let mode: Mode = 'valid';
  let llmFailuresRemaining = 0;
  let originalEnvironment: Map<string, string | undefined>;

  beforeAll(async () => {
    originalEnvironment = captureEnvironment();
    let phase = 'start-postgres';
    try {
      postgres = await startPostgres();
      process.env.DATABASE_URL = postgres.databaseUrl;
      phase = 'postgres-readiness-and-migration';
      const prepared = await preparePostgres(postgres);
      process.stdout.write(
        `${JSON.stringify({
          event: 'e2e.postgres.ready',
          host: postgres.host,
          port: postgres.port,
          database: postgres.database,
          containerId: postgres.containerId.slice(0, 12),
          readinessAttempts: prepared.readinessAttempts,
          readinessDurationMs: prepared.readinessDurationMs,
          migration: 'node_modules/.bin/prisma migrate deploy',
        })}\n`,
      );

      phase = 'start-redis';
      redisContainer = await startRedis();
      phase = 'start-mock-http';
      await external.start();
      setEnvironment(postgres.databaseUrl, redisContainer, external.baseUrl, webhookSecret);
      external.respondWith((recorded) => mockExternalResponse(recorded));
      phase = 'compile-app-module';
      const { AppModule } = await import('../../src/app.module');

      const module = await Test.createTestingModule({ imports: [AppModule] })
        .overrideProvider(JIRA_PORT)
        .useValue(
          new JiraAdapter(external.baseUrl, 'e2e@example.com', 'jira-token', {
            acceptanceCriteria: 'customfield_ac',
            businessObjective: 'customfield_objective',
            businessRules: 'customfield_rules',
            nonFunctionalRequirements: 'customfield_nfr',
          }),
        )
        .overrideProvider(GIT_REPOSITORY_PORT)
        .useValue(new GitHubAdapter('owner', 'repo', 'github-token', external.baseUrl))
        .overrideProvider(SPECIFICATION_GENERATOR_PORT)
        .useValue(new LlmAdapter('llm-key', 'e2e-model', 5_000, 0, external.baseUrl))
        .compile();

      phase = 'initialize-nest-application';
      app = module.createNestApplication({ rawBody: true });
      app.setGlobalPrefix('api/v1');
      app.useGlobalPipes(createValidationPipe());
      app.useGlobalFilters(new AppErrorFilter());
      await app.init();
      await app.listen(0, '127.0.0.1');
      prisma = app.get(PrismaService);
      redis = app.get(Redis);
      queue = app.get<Queue>(getQueueToken('sdd-story-processing'));
    } catch (error: unknown) {
      const failure = error instanceof Error ? error : new Error('Unknown E2E bootstrap failure');
      process.stderr.write(
        `${JSON.stringify({
          event: 'e2e.bootstrap.failed',
          phase,
          errorName: failure.name,
          errorMessage: failure.message,
          errorStack: failure.stack,
          postgresContainerId: postgres?.containerId.slice(0, 12),
          postgresHost: postgres?.host,
          postgresPort: postgres?.port,
        })}\n`,
      );
      throw error;
    }
  }, 120_000);

  beforeEach(async () => {
    external.requests.length = 0;
    llmFailuresRemaining = 0;
    await queue.obliterate({ force: true });
    await redis.del('sdd:issue:SFA-142');
    await prisma.generatedArtifact.deleteMany();
    await prisma.specification.deleteMany();
    await prisma.auditLog.deleteMany();
    await prisma.outboxEvent.deleteMany();
    await prisma.sddExecution.deleteMany();
    await prisma.webhookEvent.deleteMany();
  });

  afterAll(async () => {
    const cleanupErrors: Error[] = [];
    await cleanup('nest-application', () => app?.close(), cleanupErrors);
    await cleanup('mock-http', () => external.stop(), cleanupErrors);
    await cleanup('redis-container', () => redisContainer?.container.stop(), cleanupErrors);
    await cleanup('postgres-container', () => postgres?.container.stop(), cleanupErrors);
    restoreEnvironment(originalEnvironment);
    if (cleanupErrors.length) throw new AggregateError(cleanupErrors, 'E2E cleanup failed');
  });

  it('E2E-WORKFLOW-01 processes a complete valid story', async () => {
    mode = 'valid';
    await sendWebhook('event-valid', 'corr-valid').expect(202, {
      accepted: true,
      eventId: 'event-valid',
      correlationId: 'corr-valid',
    });

    const execution = await waitForExecution('event-valid', 'REVIEW');
    expect(execution).toMatchObject({
      definitionOfReadyScore: 95,
      specificationVersion: 1,
      pullRequestNumber: 41,
      pullRequestUrl: 'https://github.test/pull/41',
    });
    expect(await waitForWebhookProcessed('event-valid')).toMatchObject({
      status: 'PROCESSED',
      correlationId: 'corr-valid',
    });
    expect(await prisma.outboxEvent.findMany()).toEqual([
      expect.objectContaining({ status: 'PROCESSED', attempts: 1 }),
    ]);
    expect(await prisma.specification.count()).toBe(1);
    expect(await prisma.generatedArtifact.count()).toBeGreaterThan(0);
    expect(await prisma.auditLog.findMany({ orderBy: { createdAt: 'asc' } })).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ action: 'webhook.received', status: 'SUCCESS' }),
        expect.objectContaining({ action: 'dor.validation.completed', status: 'SUCCESS' }),
      ]),
    );
    expect(countRequests('POST', '/chat/completions')).toBe(1);
    expect(countRequests('POST', '/repos/owner/repo/pulls')).toBe(1);
    expect(countRequests('POST', '/rest/api/3/issue/SFA-142/transitions')).toBe(2);
    await expectLockReleased();
  });

  it('E2E-WORKFLOW-02 blocks an incomplete story without generation or publication', async () => {
    mode = 'blocked';
    await sendWebhook('event-blocked', 'corr-blocked').expect(202);

    const execution = await waitForExecution('event-blocked', 'BLOCKED');
    expect(execution.definitionOfReadyScore).toBeLessThan(80);
    expect(await prisma.specification.count()).toBe(0);
    expect(await prisma.generatedArtifact.count()).toBe(0);
    expect(
      await prisma.auditLog.findFirst({ where: { action: 'dor.validation.completed' } }),
    ).toMatchObject({ status: 'BLOCKED', correlationId: 'corr-blocked' });
    expect(countRequests('POST', '/chat/completions')).toBe(0);
    expect(external.requests.some((item) => item.url.startsWith('/repos/'))).toBe(false);
    expect(countRequests('POST', '/rest/api/3/issue/SFA-142/comment')).toBe(1);
    expect(countRequests('POST', '/rest/api/3/issue/SFA-142/transitions')).toBe(1);
    expect(await waitForWebhookProcessed('event-blocked')).toMatchObject({ status: 'PROCESSED' });
    await expectLockReleased();
  });

  it('E2E-WORKFLOW-03 accepts one of two concurrent duplicate webhooks', async () => {
    mode = 'duplicate';
    const [first, second] = await Promise.all([
      sendWebhook('event-concurrent', 'corr-concurrent'),
      sendWebhook('event-concurrent', 'corr-concurrent'),
    ]);
    const firstBody = first.body as Record<string, unknown>;
    const secondBody = second.body as Record<string, unknown>;
    expect([first.status, second.status]).toEqual([202, 202]);
    expect([firstBody.accepted, secondBody.accepted].sort()).toEqual([false, true]);
    expect([firstBody.duplicate, secondBody.duplicate].filter(Boolean)).toHaveLength(1);

    await waitForExecution('event-concurrent', 'REVIEW');
    expect(await prisma.webhookEvent.count()).toBe(1);
    expect(await prisma.sddExecution.count()).toBe(1);
    expect(await prisma.outboxEvent.count()).toBe(1);
    expect(await prisma.specification.count()).toBe(1);
    expect(countRequests('POST', '/chat/completions')).toBe(1);
    expect(countRequests('POST', '/repos/owner/repo/pulls')).toBe(1);
    await expectLockReleased();
  });

  it('E2E-WORKFLOW-04 retries a recoverable temporary failure and completes', async () => {
    mode = 'retry';
    llmFailuresRemaining = 1;
    await sendWebhook('event-retry', 'corr-retry').expect(202);

    const execution = await waitForExecution('event-retry', 'REVIEW', 20_000);
    expect(execution.errorCode).toBeNull();
    expect(countRequests('POST', '/chat/completions')).toBe(2);
    expect(await prisma.sddExecution.count()).toBe(1);
    expect(await prisma.specification.count()).toBe(1);
    const job = await queue.getJob('jira-event-retry');
    expect(job?.attemptsMade).toBe(2);
    expect(await waitForWebhookProcessed('event-retry')).toMatchObject({ status: 'PROCESSED' });
    await expectLockReleased();
  });

  function sendWebhook(eventId: string, correlationId: string) {
    const body = JSON.stringify({
      eventId,
      issueId: '142',
      issueKey: 'SFA-142',
      projectKey: 'SFA',
      fromStatus: 'Backlog',
      toStatus: 'Ready for Spec',
      updatedAt: '2026-07-15T12:00:00.000Z',
    });
    const timestamp = String(Math.floor(Date.now() / 1_000));
    const signature = createHmac('sha256', webhookSecret)
      .update(`${timestamp}.${body}`)
      .digest('hex');
    if (!app) throw new Error('Nest application is not running');
    return request(app.getHttpServer() as Server)
      .post('/api/v1/webhooks/jira')
      .set('Content-Type', 'application/json')
      .set('X-Correlation-ID', correlationId)
      .set('X-SDD-Timestamp', timestamp)
      .set('X-SDD-Signature', `sha256=${signature}`)
      .send(body);
  }

  async function waitForExecution(eventId: string, status: string, timeoutMs = 12_000) {
    const deadline = Date.now() + timeoutMs;
    while (Date.now() < deadline) {
      const execution = await prisma.sddExecution.findUnique({ where: { eventId } });
      if (execution?.status === status) return execution;
      await new Promise((resolve) => setTimeout(resolve, 50));
    }
    const execution = await prisma.sddExecution.findUnique({ where: { eventId } });
    throw new Error(`Execution ${eventId} did not reach ${status}; current=${execution?.status}`);
  }

  async function expectLockReleased(): Promise<void> {
    await expect(redis.exists('sdd:issue:SFA-142')).resolves.toBe(0);
  }

  async function waitForWebhookProcessed(eventId: string) {
    const deadline = Date.now() + 2_000;
    while (Date.now() < deadline) {
      const webhook = await prisma.webhookEvent.findUnique({ where: { externalEventId: eventId } });
      if (webhook?.status === 'PROCESSED') return webhook;
      await new Promise((resolve) => setTimeout(resolve, 20));
    }
    throw new Error(`Webhook ${eventId} did not reach PROCESSED`);
  }

  function countRequests(method: string, url: string): number {
    return external.requests.filter((item) => item.method === method && item.url === url).length;
  }

  function mockExternalResponse(recorded: RecordedRequest) {
    if (recorded.url === '/rest/api/3/issue/SFA-142' && recorded.method === 'GET')
      return { body: jiraIssue(mode === 'blocked') };
    if (recorded.url.endsWith('/transitions') && recorded.method === 'GET')
      return {
        body: {
          transitions: [
            { id: '1', to: { name: 'Spec Processing' } },
            { id: '2', to: { name: 'Spec Review' } },
            { id: '3', to: { name: 'Spec Blocked' } },
            { id: '4', to: { name: 'Spec Error' } },
          ],
        },
      };
    if (recorded.url.startsWith('/rest/api/3/issue/'))
      return { status: recorded.url.endsWith('/transitions') ? 204 : 201, body: {} };
    if (recorded.url === '/chat/completions') {
      if (llmFailuresRemaining-- > 0) return { status: 503, body: { error: 'temporary' } };
      return { body: { choices: [{ message: { content: JSON.stringify(validSpecification) } }] } };
    }
    if (recorded.url === '/repos/owner/repo/pulls' && recorded.method === 'GET')
      return { body: [] };
    if (recorded.url.includes('/git/ref/heads/spec%2F')) return { status: 404 };
    if (recorded.url.endsWith('/git/ref/heads/main'))
      return { body: { object: { sha: 'base-sha' } } };
    if (recorded.url === '/repos/owner/repo/pulls' && recorded.method === 'POST')
      return { status: 201, body: { number: 41, html_url: 'https://github.test/pull/41' } };
    return { status: 201, body: {} };
  }
});

function setEnvironment(
  databaseUrl: string,
  redis: StartedRedis,
  externalBaseUrl: string,
  webhookSecret: string,
): void {
  Object.assign(process.env, {
    NODE_ENV: 'test',
    LOG_LEVEL: 'silent',
    DATABASE_URL: databaseUrl,
    REDIS_HOST: redis.host,
    REDIS_PORT: String(redis.port),
    REDIS_TLS: 'false',
    WEBHOOK_SECRET: webhookSecret,
    WEBHOOK_AUTH_MODE: 'hmac',
    WEBHOOK_TIMESTAMP_TOLERANCE_SECONDS: '300',
    WEBHOOK_MAX_PAYLOAD_BYTES: '262144',
    WEBHOOK_RATE_LIMIT_TTL_SECONDS: '60',
    WEBHOOK_RATE_LIMIT_MAX: '100',
    ADMIN_API_KEY: 'e2e-admin-key-at-least-16',
    JIRA_BASE_URL: externalBaseUrl,
    JIRA_EMAIL: 'e2e@example.com',
    JIRA_API_TOKEN: 'jira-token',
    JIRA_FIELD_ACCEPTANCE_CRITERIA: 'customfield_ac',
    JIRA_FIELD_BUSINESS_OBJECTIVE: 'customfield_objective',
    JIRA_FIELD_BUSINESS_RULES: 'customfield_rules',
    JIRA_FIELD_NON_FUNCTIONAL_REQUIREMENTS: 'customfield_nfr',
    JIRA_STATUS_READY_FOR_SPEC: 'Ready for Spec',
    JIRA_STATUS_SPEC_PROCESSING: 'Spec Processing',
    JIRA_STATUS_SPEC_REVIEW: 'Spec Review',
    JIRA_STATUS_SPEC_BLOCKED: 'Spec Blocked',
    JIRA_STATUS_SPEC_ERROR: 'Spec Error',
    GITHUB_AUTH_MODE: 'token',
    GITHUB_OWNER: 'owner',
    GITHUB_REPOSITORY: 'repo',
    GITHUB_BASE_BRANCH: 'main',
    GITHUB_TOKEN: 'github-token',
    GITHUB_REVIEWERS: '',
    LLM_API_KEY: 'llm-key',
    LLM_MODEL: 'e2e-model',
    LLM_TIMEOUT_MS: '5000',
    LLM_MAX_RETRIES: '0',
    DOR_MINIMUM_SCORE: '80',
    QUEUE_LOCK_TTL_MS: '3000',
    SPEC_PROMPT_VERSION: '1',
    SPEC_SCHEMA_VERSION: '1',
  });
}

const MODIFIED_ENVIRONMENT_KEYS = [
  'NODE_ENV',
  'LOG_LEVEL',
  'DATABASE_URL',
  'REDIS_HOST',
  'REDIS_PORT',
  'REDIS_TLS',
  'WEBHOOK_SECRET',
  'WEBHOOK_AUTH_MODE',
  'WEBHOOK_TIMESTAMP_TOLERANCE_SECONDS',
  'WEBHOOK_MAX_PAYLOAD_BYTES',
  'WEBHOOK_RATE_LIMIT_TTL_SECONDS',
  'WEBHOOK_RATE_LIMIT_MAX',
  'ADMIN_API_KEY',
  'JIRA_BASE_URL',
  'JIRA_EMAIL',
  'JIRA_API_TOKEN',
  'JIRA_FIELD_ACCEPTANCE_CRITERIA',
  'JIRA_FIELD_BUSINESS_OBJECTIVE',
  'JIRA_FIELD_BUSINESS_RULES',
  'JIRA_FIELD_NON_FUNCTIONAL_REQUIREMENTS',
  'JIRA_STATUS_READY_FOR_SPEC',
  'JIRA_STATUS_SPEC_PROCESSING',
  'JIRA_STATUS_SPEC_REVIEW',
  'JIRA_STATUS_SPEC_BLOCKED',
  'JIRA_STATUS_SPEC_ERROR',
  'GITHUB_AUTH_MODE',
  'GITHUB_OWNER',
  'GITHUB_REPOSITORY',
  'GITHUB_BASE_BRANCH',
  'GITHUB_TOKEN',
  'GITHUB_REVIEWERS',
  'LLM_API_KEY',
  'LLM_MODEL',
  'LLM_TIMEOUT_MS',
  'LLM_MAX_RETRIES',
  'DOR_MINIMUM_SCORE',
  'QUEUE_LOCK_TTL_MS',
  'SPEC_PROMPT_VERSION',
  'SPEC_SCHEMA_VERSION',
] as const;

function captureEnvironment(): Map<string, string | undefined> {
  return new Map(MODIFIED_ENVIRONMENT_KEYS.map((key) => [key, process.env[key]]));
}

function restoreEnvironment(original: Map<string, string | undefined>): void {
  for (const [key, value] of original) {
    if (value === undefined) Reflect.deleteProperty(process.env, key);
    else process.env[key] = value;
  }
}

async function cleanup(
  name: string,
  close: () => Promise<unknown> | undefined,
  errors: Error[],
): Promise<void> {
  try {
    await close();
  } catch (error: unknown) {
    errors.push(error instanceof Error ? error : new Error(`Failed to close ${name}`));
  }
}

function jiraIssue(blocked: boolean) {
  return {
    id: '142',
    key: 'SFA-142',
    fields: {
      summary: blocked ? 'Mejorar registro de asistencia' : 'Registrar asistencia',
      description: blocked
        ? null
        : 'Como instructor debo registrar asistencia para auditar resultados',
      issuetype: { name: 'Story' },
      status: { name: 'Ready for Spec' },
      priority: { name: 'High' },
      updated: '2026-07-15T12:00:00.000Z',
      labels: ['sdd'],
      customfield_ac: blocked ? [] : ['AC one', 'AC two'],
      customfield_objective: blocked ? null : 'Reducir carga operativa',
      customfield_rules: blocked ? [] : ['Solo instructores'],
      customfield_nfr: blocked ? [] : ['Auditoría completa'],
    },
  };
}
