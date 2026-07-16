import { PrismaClient } from '@prisma/client';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { Test, TestingModule } from '@nestjs/testing';
import {
  OUTBOX_REPOSITORY,
  EXECUTION_REPOSITORY,
  AUDIT_PORT,
  WEBHOOK_EVENT_REPOSITORY,
} from '../../src/application/ports/repositories.port';
import {
  PrismaExecutionRepository,
  PrismaAuditAdapter,
  PrismaOutboxRepository,
  PrismaWebhookEventRepository,
} from '../../src/infrastructure/persistence/prisma.repositories';
import { PrismaService } from '../../src/infrastructure/persistence/prisma.service';
import {
  preparePostgres,
  startPostgres,
  StartedPostgres,
} from '../containers/postgres-test-container';

describe('PostgreSQL persistence and outbox', () => {
  let postgres: StartedPostgres;
  let prisma: PrismaClient;
  let service: PrismaService;
  let intake: PrismaWebhookEventRepository;
  let outbox: PrismaOutboxRepository;
  let executions: PrismaExecutionRepository;
  let audit: PrismaAuditAdapter;
  let moduleRef: TestingModule;

  beforeAll(async () => {
    postgres = await startPostgres();
    process.env.DATABASE_URL = postgres.databaseUrl;
    await preparePostgres(postgres);
    prisma = new PrismaClient({ datasources: { db: { url: postgres.databaseUrl } } });
    service = prisma as PrismaService;
    moduleRef = await Test.createTestingModule({
      providers: [
        PrismaWebhookEventRepository,
        PrismaExecutionRepository,
        PrismaAuditAdapter,
        PrismaOutboxRepository,
        { provide: PrismaService, useValue: service },
        { provide: WEBHOOK_EVENT_REPOSITORY, useExisting: PrismaWebhookEventRepository },
        { provide: EXECUTION_REPOSITORY, useExisting: PrismaExecutionRepository },
        { provide: AUDIT_PORT, useExisting: PrismaAuditAdapter },
        { provide: OUTBOX_REPOSITORY, useExisting: PrismaOutboxRepository },
      ],
    }).compile();
    intake = moduleRef.get(WEBHOOK_EVENT_REPOSITORY);
    executions = moduleRef.get(EXECUTION_REPOSITORY);
    audit = moduleRef.get(AUDIT_PORT);
    outbox = moduleRef.get(OUTBOX_REPOSITORY);
  });
  beforeEach(async () => {
    await prisma.generatedArtifact.deleteMany();
    await prisma.specification.deleteMany();
    await prisma.auditLog.deleteMany();
    await prisma.outboxEvent.deleteMany();
    await prisma.sddExecution.deleteMany();
    await prisma.webhookEvent.deleteMany();
  });
  afterAll(async () => {
    await moduleRef.close();
    await prisma.$disconnect();
    await postgres.container.stop();
  });

  const event = (id: string) => ({
    externalEventId: id,
    issueKey: 'SFA-142',
    projectKey: 'SFA',
    correlationId: `corr-${id}`,
    payload: { eventId: id, issueKey: 'SFA-142', projectKey: 'SFA', correlationId: `corr-${id}` },
  });

  it('resolves the outbox repository and executes a real transaction', async () => {
    expect(outbox).toBeDefined();
    await expect(outbox.claimPending(1)).resolves.toEqual([]);
  });

  it('resolves the webhook repository with a valid PrismaService', () => {
    expect(intake).toBeDefined();
  });

  it('resolves the execution repository and creates a queued execution', async () => {
    expect(executions).toBeDefined();
    const input = { issueKey: 'SFA-142', projectKey: 'SFA', eventId: 'execution-event' };
    const execution = await executions.createQueued(input);
    const duplicate = await executions.createQueued(input);

    expect(execution).toMatchObject({ ...input, status: 'QUEUED' });
    expect(duplicate.id).toBe(execution.id);
    await expect(
      prisma.sddExecution.findUnique({ where: { eventId: input.eventId } }),
    ).resolves.toMatchObject({ ...input, status: 'QUEUED' });
  });

  it('maps a workflow payload explicitly and preserves an advanced state', async () => {
    const workflowPayload = {
      eventId: 'wide-workflow-event',
      issueId: '142',
      issueKey: 'SFA-142',
      projectKey: 'SFA',
      fromStatus: 'Backlog',
      toStatus: 'Ready for Spec',
      updatedAt: '2026-07-15T12:00:00.000Z',
      correlationId: 'corr-wide',
    };
    const created = await executions.createQueued(workflowPayload);
    await prisma.sddExecution.update({
      where: { id: created.id },
      data: { status: 'REVIEW', pullRequestNumber: 41 },
    });
    const duplicate = await executions.createQueued(workflowPayload);

    expect(created).toMatchObject({
      eventId: workflowPayload.eventId,
      issueKey: workflowPayload.issueKey,
      projectKey: workflowPayload.projectKey,
      status: 'QUEUED',
    });
    expect(duplicate).toMatchObject({ status: 'REVIEW', pullRequestNumber: 41 });
  });

  it('resolves the audit adapter and persists an audit row', async () => {
    expect(audit).toBeDefined();
    const execution = await executions.createQueued({
      eventId: 'audit-event',
      issueKey: 'SFA-142',
      projectKey: 'SFA',
    });
    await audit.write({
      executionId: execution.id,
      issueKey: 'SFA-142',
      correlationId: 'test-correlation-id',
      action: 'test.audit',
      status: 'SUCCESS',
      metadata: {},
    });

    await expect(
      prisma.auditLog.findFirst({ where: { executionId: execution.id } }),
    ).resolves.toMatchObject({
      action: 'test.audit',
      status: 'SUCCESS',
      issueKey: 'SFA-142',
      correlationId: 'test-correlation-id',
    });
  });

  it('DB-01/IDEM-01 creates a webhook only once', async () => {
    expect((await intake.accept(event('event-1'))).accepted).toBe(true);
    expect((await intake.accept(event('event-1'))).accepted).toBe(false);
    expect(await prisma.webhookEvent.count()).toBe(1);
  });
  it('DB-02/DB-05/OUTBOX-01 atomically creates execution, audit and outbox', async () => {
    await intake.accept(event('event-2'));
    expect(await prisma.sddExecution.count()).toBe(1);
    expect(await prisma.auditLog.count()).toBe(1);
    expect(await prisma.outboxEvent.count()).toBe(1);
  });
  it('IDEM-02 resolves concurrent duplicate intake deterministically', async () => {
    const results = await Promise.all([intake.accept(event('race')), intake.accept(event('race'))]);
    expect(results.filter((result) => result.accepted)).toHaveLength(1);
    expect(await prisma.outboxEvent.count()).toBe(1);
    expect(await prisma.sddExecution.count()).toBe(1);
  });
  it('OUTBOX-03 claims once and can be returned to pending', async () => {
    await intake.accept(event('outbox'));
    const first = await outbox.claimPending(10);
    expect(first).toHaveLength(1);
    expect(await outbox.claimPending(10)).toHaveLength(0);
    await outbox.markPending(first[0]!.id, 'RedisUnavailable', 0);
    expect(await outbox.claimPending(10)).toHaveLength(1);
  });
  it('DB-04 rejects duplicate issue version', async () => {
    const one = await intake.accept(event('v1'));
    const two = await intake.accept(event('v2'));
    await prisma.sddExecution.update({
      where: { id: one.executionId },
      data: { specificationVersion: 1 },
    });
    await expect(
      prisma.sddExecution.update({
        where: { id: two.executionId },
        data: { specificationVersion: 1 },
      }),
    ).rejects.toMatchObject({ code: 'P2002' });
  });
});
