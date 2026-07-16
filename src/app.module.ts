import { BullModule } from '@nestjs/bullmq';
import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { LoggerModule } from 'nestjs-pino';
import { Redis } from 'ioredis';
import {
  ProcessJiraStoryUseCase,
  WORKFLOW_CONFIGURATION,
  WorkflowConfiguration,
} from './application/use-cases/process-jira-story.use-case';
import { GIT_REPOSITORY_PORT } from './application/ports/git-repository.port';
import { JIRA_PORT } from './application/ports/jira.port';
import {
  AUDIT_PORT,
  DISTRIBUTED_LOCK_PORT,
  EXECUTION_REPOSITORY,
  OUTBOX_REPOSITORY,
  WEBHOOK_EVENT_REPOSITORY,
} from './application/ports/repositories.port';
import { SPECIFICATION_GENERATOR_PORT } from './application/ports/specification-generator.port';
import { DefinitionOfReadyEvaluator } from './domain/jira-story/definition-of-ready';
import { HealthController } from './health/health.controller';
import { GitHubAdapter } from './infrastructure/github/github.adapter';
import { JiraAdapter } from './infrastructure/jira/jira.adapter';
import { RedisLockAdapter } from './infrastructure/locking/redis-lock.adapter';
import { LlmAdapter } from './infrastructure/llm/llm.adapter';
import {
  PrismaAuditAdapter,
  PrismaExecutionRepository,
  PrismaOutboxRepository,
  PrismaWebhookEventRepository,
} from './infrastructure/persistence/prisma.repositories';
import { PrismaService } from './infrastructure/persistence/prisma.service';
import { StoryProcessor } from './infrastructure/queue/story.processor';
import { OutboxDispatcherService } from './infrastructure/queue/outbox-dispatcher.service';
import { validateEnvironment } from './shared/config/environment';
import { WebhookAuthenticator } from './shared/security/webhook-authenticator';
import { ExecutionsController } from './interfaces/http/controllers/executions.controller';
import { WebhookController } from './interfaces/http/controllers/webhook.controller';
import { AdminApiKeyGuard } from './interfaces/http/guards/admin-api-key.guard';
import { RedisRateLimiterService } from './infrastructure/security/redis-rate-limiter.service';
import { RedisService } from './infrastructure/redis/redis.service';
@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, validate: validateEnvironment }),
    LoggerModule.forRoot({
      pinoHttp: {
        level: process.env.LOG_LEVEL ?? 'info',
        redact: [
          'req.headers.authorization',
          'req.headers.x-api-key',
          'req.headers.x-sdd-signature',
          'req.headers.cookie',
          'res.headers.set-cookie',
        ],
      },
    }),
    BullModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (c: ConfigService) => ({
        connection: {
          host: c.getOrThrow('REDIS_HOST'),
          port: c.getOrThrow<number>('REDIS_PORT'),
          password: c.get('REDIS_PASSWORD') || undefined,
          tls: c.get('REDIS_TLS') ? {} : undefined,
        },
      }),
    }),
    BullModule.registerQueue({ name: 'sdd-story-processing' }),
  ],
  controllers: [WebhookController, ExecutionsController, HealthController],
  providers: [
    PrismaService,
    PrismaWebhookEventRepository,
    PrismaExecutionRepository,
    PrismaOutboxRepository,
    PrismaAuditAdapter,
    AdminApiKeyGuard,
    RedisRateLimiterService,
    StoryProcessor,
    OutboxDispatcherService,
    ProcessJiraStoryUseCase,
    {
      provide: Redis,
      inject: [ConfigService],
      useFactory: (c: ConfigService) =>
        new RedisService({
          host: c.getOrThrow('REDIS_HOST'),
          port: c.getOrThrow<number>('REDIS_PORT'),
          password: c.get('REDIS_PASSWORD') || undefined,
          tls: c.get('REDIS_TLS') ? {} : undefined,
          maxRetriesPerRequest: null,
        }),
    },
    { provide: WEBHOOK_EVENT_REPOSITORY, useExisting: PrismaWebhookEventRepository },
    { provide: OUTBOX_REPOSITORY, useExisting: PrismaOutboxRepository },
    { provide: EXECUTION_REPOSITORY, useExisting: PrismaExecutionRepository },
    { provide: AUDIT_PORT, useExisting: PrismaAuditAdapter },
    { provide: DISTRIBUTED_LOCK_PORT, useClass: RedisLockAdapter },
    {
      provide: WebhookAuthenticator,
      inject: [ConfigService],
      useFactory: (c: ConfigService) =>
        new WebhookAuthenticator(
          c.getOrThrow('WEBHOOK_SECRET'),
          c.getOrThrow('WEBHOOK_AUTH_MODE'),
          c.getOrThrow('WEBHOOK_TIMESTAMP_TOLERANCE_SECONDS'),
        ),
    },
    {
      provide: DefinitionOfReadyEvaluator,
      inject: [ConfigService],
      useFactory: (c: ConfigService) =>
        new DefinitionOfReadyEvaluator(c.getOrThrow('DOR_MINIMUM_SCORE')),
    },
    {
      provide: JIRA_PORT,
      inject: [ConfigService],
      useFactory: (c: ConfigService) =>
        new JiraAdapter(
          c.getOrThrow('JIRA_BASE_URL'),
          c.getOrThrow('JIRA_EMAIL'),
          c.getOrThrow('JIRA_API_TOKEN'),
          {
            acceptanceCriteria: c.get('JIRA_FIELD_ACCEPTANCE_CRITERIA') ?? '',
            businessObjective: c.get('JIRA_FIELD_BUSINESS_OBJECTIVE') ?? '',
            businessRules: c.get('JIRA_FIELD_BUSINESS_RULES') ?? '',
            nonFunctionalRequirements: c.get('JIRA_FIELD_NON_FUNCTIONAL_REQUIREMENTS') ?? '',
          },
        ),
    },
    {
      provide: GIT_REPOSITORY_PORT,
      inject: [ConfigService],
      useFactory: (c: ConfigService) =>
        new GitHubAdapter(
          c.getOrThrow('GITHUB_OWNER'),
          c.getOrThrow('GITHUB_REPOSITORY'),
          c.getOrThrow('GITHUB_TOKEN'),
        ),
    },
    {
      provide: SPECIFICATION_GENERATOR_PORT,
      inject: [ConfigService],
      useFactory: (c: ConfigService) =>
        new LlmAdapter(
          c.getOrThrow('LLM_API_KEY'),
          c.getOrThrow('LLM_MODEL'),
          c.getOrThrow('LLM_TIMEOUT_MS'),
          c.getOrThrow('LLM_MAX_RETRIES'),
        ),
    },
    {
      provide: WORKFLOW_CONFIGURATION,
      inject: [ConfigService],
      useFactory: (c: ConfigService): WorkflowConfiguration => ({
        ready: c.getOrThrow('JIRA_STATUS_READY_FOR_SPEC'),
        processing: c.getOrThrow('JIRA_STATUS_SPEC_PROCESSING'),
        review: c.getOrThrow('JIRA_STATUS_SPEC_REVIEW'),
        blocked: c.getOrThrow('JIRA_STATUS_SPEC_BLOCKED'),
        error: c.getOrThrow('JIRA_STATUS_SPEC_ERROR'),
        baseBranch: c.getOrThrow('GITHUB_BASE_BRANCH'),
        promptVersion: c.getOrThrow('SPEC_PROMPT_VERSION'),
        schemaVersion: c.getOrThrow('SPEC_SCHEMA_VERSION'),
        lockTtlMs: c.getOrThrow('QUEUE_LOCK_TTL_MS'),
        reviewers: c
          .getOrThrow<string>('GITHUB_REVIEWERS')
          .split(',')
          .map((x) => x.trim())
          .filter(Boolean),
      }),
    },
  ],
})
export class AppModule {}
