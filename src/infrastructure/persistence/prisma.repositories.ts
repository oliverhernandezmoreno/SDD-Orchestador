import { Inject, Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { randomUUID } from 'node:crypto';
import {
  AuditPort,
  CreateQueuedExecutionCommand,
  ExecutionRecord,
  ExecutionRepository,
  OutboxRecord,
  OutboxRepository,
  WebhookEventInput,
  WebhookEventRepository,
} from '../../application/ports/repositories.port';
import { PrismaService } from './prisma.service';
@Injectable()
export class PrismaWebhookEventRepository implements WebhookEventRepository {
  public constructor(@Inject(PrismaService) private readonly prisma: PrismaService) {}
  public async accept(
    input: WebhookEventInput,
  ): Promise<import('../../application/ports/repositories.port').WebhookIntakeResult> {
    try {
      const executionId = randomUUID();
      await this.prisma.$transaction(async (tx) => {
        await tx.webhookEvent.create({
          data: {
            id: randomUUID(),
            externalEventId: input.externalEventId,
            issueKey: input.issueKey,
            payload: input.payload as Prisma.InputJsonValue,
            correlationId: input.correlationId,
            updatedAt: new Date(),
          },
        });
        await tx.sddExecution.create({
          data: {
            id: executionId,
            issueKey: input.issueKey,
            projectKey: input.projectKey,
            eventId: input.externalEventId,
            status: 'QUEUED',
            updatedAt: new Date(),
          },
        });
        await tx.auditLog.create({
          data: {
            id: randomUUID(),
            executionId,
            issueKey: input.issueKey,
            correlationId: input.correlationId,
            action: 'webhook.received',
            status: 'SUCCESS',
            metadata: {},
          },
        });
        await tx.outboxEvent.create({
          data: {
            id: randomUUID(),
            aggregateType: 'WebhookEvent',
            aggregateId: input.externalEventId,
            eventType: 'generate-specification',
            payload: input.payload as Prisma.InputJsonValue,
            updatedAt: new Date(),
          },
        });
      });
      return { accepted: true, executionId };
    } catch (error: unknown) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002')
        return { accepted: false };
      throw error;
    }
  }
  public async markProcessed(externalEventId: string): Promise<void> {
    await this.prisma.webhookEvent.update({
      where: { externalEventId },
      data: { status: 'PROCESSED', processedAt: new Date() },
    });
  }
}

@Injectable()
export class PrismaOutboxRepository implements OutboxRepository {
  public constructor(@Inject(PrismaService) private readonly prisma: PrismaService) {}
  public async claimPending(limit: number): Promise<OutboxRecord[]> {
    return this.prisma.$transaction(async (tx) => {
      await tx.$executeRaw`UPDATE "OutboxEvent" SET "status" = 'PENDING', "updatedAt" = NOW(), "lastError" = 'RecoveredStaleClaim' WHERE "status" = 'PROCESSING' AND "updatedAt" < NOW() - INTERVAL '5 minutes'`;
      const rows = await tx.$queryRaw<
        Array<{ id: string; payload: Prisma.JsonValue; attempts: number }>
      >`SELECT "id", "payload", "attempts" FROM "OutboxEvent" WHERE "status" = 'PENDING' AND "availableAt" <= NOW() ORDER BY "createdAt" FOR UPDATE SKIP LOCKED LIMIT ${limit}`;
      if (rows.length)
        await tx.outboxEvent.updateMany({
          where: { id: { in: rows.map((row) => row.id) }, status: 'PENDING' },
          data: { status: 'PROCESSING', attempts: { increment: 1 } },
        });
      return rows.map((row) => ({
        id: row.id,
        payload: row.payload as Record<string, string>,
        attempts: row.attempts + 1,
      }));
    });
  }
  public async markProcessed(id: string): Promise<void> {
    await this.prisma.outboxEvent.update({
      where: { id },
      data: { status: 'PROCESSED', processedAt: new Date(), lastError: null },
    });
  }
  public async markPending(id: string, safeError: string, delayMs: number): Promise<void> {
    await this.prisma.outboxEvent.update({
      where: { id },
      data: {
        status: 'PENDING',
        lastError: safeError.slice(0, 500),
        availableAt: new Date(Date.now() + delayMs),
      },
    });
  }
}
@Injectable()
export class PrismaExecutionRepository implements ExecutionRepository {
  public constructor(@Inject(PrismaService) private readonly prisma: PrismaService) {}
  private map(value: {
    id: string;
    issueKey: string;
    projectKey: string;
    eventId: string;
    status: string;
    inputHash: string | null;
    definitionOfReadyScore: number | null;
    specificationVersion: number | null;
    pullRequestNumber: number | null;
    pullRequestUrl: string | null;
  }): ExecutionRecord {
    return { ...value, status: value.status as ExecutionRecord['status'] };
  }
  public async createQueued(input: CreateQueuedExecutionCommand): Promise<ExecutionRecord> {
    const createData = {
      id: randomUUID(),
      eventId: input.eventId,
      issueKey: input.issueKey,
      projectKey: input.projectKey,
      status: 'QUEUED',
      updatedAt: new Date(),
    } satisfies Prisma.SddExecutionCreateInput;
    return this.map(
      await this.prisma.sddExecution.upsert({
        where: { eventId: input.eventId },
        create: createData,
        update: {},
      }),
    );
  }
  public async update(
    id: string,
    input: Partial<ExecutionRecord> & {
      dor?: import('../../domain/jira-story/definition-of-ready').DefinitionOfReadyResult;
      errorCode?: string | null;
      errorMessage?: string | null;
    },
  ): Promise<ExecutionRecord> {
    const { dor, ...record } = input;
    const data: Prisma.SddExecutionUpdateInput = {
      ...record,
      definitionOfReadyResult: dor as unknown as Prisma.InputJsonValue | undefined,
      definitionOfReadyScore: dor?.score ?? record.definitionOfReadyScore,
    };
    return this.map(await this.prisma.sddExecution.update({ where: { id }, data }));
  }
  public async allocateVersion(issueKey: string): Promise<number> {
    const value = await this.prisma.specification.aggregate({
      where: { issueKey },
      _max: { version: true },
    });
    return (value._max.version ?? 0) + 1;
  }
  public async saveSpecification(
    input: Parameters<ExecutionRepository['saveSpecification']>[0],
  ): Promise<void> {
    await this.prisma.specification.create({
      data: {
        id: randomUUID(),
        executionId: input.executionId,
        issueKey: input.issueKey,
        version: input.version,
        inputHash: input.inputHash,
        structuredContent: input.content as Prisma.InputJsonValue,
        artifacts: { create: input.artifacts.map((item) => ({ id: randomUUID(), ...item })) },
      },
    });
  }
  public async list(
    filters: Record<string, string | number | undefined>,
  ): Promise<{ items: ExecutionRecord[]; total: number }> {
    const page = Number(filters.page ?? 1);
    const pageSize = Math.min(Number(filters.pageSize ?? 20), 100);
    const where = {
      issueKey: typeof filters.issueKey === 'string' ? filters.issueKey : undefined,
      projectKey: typeof filters.projectKey === 'string' ? filters.projectKey : undefined,
      status: typeof filters.status === 'string' ? (filters.status as never) : undefined,
      createdAt:
        filters.from || filters.to
          ? {
              gte: typeof filters.from === 'string' ? new Date(filters.from) : undefined,
              lte: typeof filters.to === 'string' ? new Date(filters.to) : undefined,
            }
          : undefined,
    };
    const [items, total] = await this.prisma.$transaction([
      this.prisma.sddExecution.findMany({
        where,
        skip: (page - 1) * pageSize,
        take: pageSize,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.sddExecution.count({ where }),
    ]);
    return { items: items.map((item) => this.map(item)), total };
  }
  public async findById(id: string): Promise<ExecutionRecord | null> {
    const item = await this.prisma.sddExecution.findUnique({ where: { id } });
    return item ? this.map(item) : null;
  }
  public async findReviewByInputHash(
    issueKey: string,
    inputHash: string,
  ): Promise<ExecutionRecord | null> {
    const item = await this.prisma.sddExecution.findFirst({
      where: { issueKey, inputHash, status: 'REVIEW' },
      orderBy: { createdAt: 'desc' },
    });
    return item ? this.map(item) : null;
  }
}
@Injectable()
export class PrismaAuditAdapter implements AuditPort {
  public constructor(@Inject(PrismaService) private readonly prisma: PrismaService) {}
  public async write(input: Parameters<AuditPort['write']>[0]): Promise<void> {
    await this.prisma.auditLog.create({
      data: {
        id: randomUUID(),
        executionId: input.executionId,
        issueKey: input.issueKey,
        correlationId: input.correlationId,
        action: input.action,
        status: input.status,
        metadata: (input.metadata ?? {}) as Prisma.InputJsonValue,
      },
    });
  }
}
