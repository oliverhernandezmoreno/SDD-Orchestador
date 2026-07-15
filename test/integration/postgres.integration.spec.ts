import { PrismaClient } from '@prisma/client';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  PrismaOutboxRepository,
  PrismaWebhookEventRepository,
} from '../../src/infrastructure/persistence/prisma.repositories';
import { PrismaService } from '../../src/infrastructure/persistence/prisma.service';
import { startPostgres, StartedPostgres } from '../containers/postgres-test-container';

describe('PostgreSQL persistence and outbox', () => {
  let postgres: StartedPostgres;
  let prisma: PrismaClient;
  let service: PrismaService;
  let intake: PrismaWebhookEventRepository;
  let outbox: PrismaOutboxRepository;

  beforeAll(async () => {
    postgres = await startPostgres();
    process.env.DATABASE_URL = postgres.databaseUrl;
    prisma = new PrismaClient({ datasources: { db: { url: postgres.databaseUrl } } });
    service = prisma as PrismaService;
    intake = new PrismaWebhookEventRepository(service);
    outbox = new PrismaOutboxRepository(service);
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
