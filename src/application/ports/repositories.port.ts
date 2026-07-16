import { DefinitionOfReadyResult } from '../../domain/jira-story/definition-of-ready';
import { GeneratedSpecification } from '../../domain/specification/generated-specification.schema';
export type ExecutionStatus =
  | 'QUEUED'
  | 'VALIDATING'
  | 'BLOCKED'
  | 'GENERATING'
  | 'PUBLISHING'
  | 'REVIEW'
  | 'FAILED'
  | 'COMPLETED';
export interface WebhookEventInput {
  externalEventId: string;
  issueKey: string;
  projectKey: string;
  payload: object;
  correlationId: string;
}
export interface WebhookIntakeResult {
  accepted: boolean;
  executionId?: string;
}
export interface WebhookEventRepository {
  accept(input: WebhookEventInput): Promise<WebhookIntakeResult>;
  markProcessed(externalEventId: string): Promise<void>;
}
export interface OutboxRecord {
  id: string;
  payload: Record<string, string>;
  attempts: number;
}
export interface OutboxRepository {
  claimPending(limit: number): Promise<OutboxRecord[]>;
  markProcessed(id: string): Promise<void>;
  markPending(id: string, safeError: string, delayMs: number): Promise<void>;
}
export interface ExecutionRecord {
  id: string;
  issueKey: string;
  projectKey: string;
  eventId: string;
  status: ExecutionStatus;
  inputHash?: string | null;
  definitionOfReadyScore?: number | null;
  specificationVersion?: number | null;
  pullRequestNumber?: number | null;
  pullRequestUrl?: string | null;
}
export interface CreateQueuedExecutionCommand {
  eventId: string;
  issueKey: string;
  projectKey: string;
}
export interface ExecutionRepository {
  createQueued(input: CreateQueuedExecutionCommand): Promise<ExecutionRecord>;
  update(
    id: string,
    input: Partial<ExecutionRecord> & {
      dor?: DefinitionOfReadyResult;
      errorCode?: string | null;
      errorMessage?: string | null;
    },
  ): Promise<ExecutionRecord>;
  allocateVersion(issueKey: string): Promise<number>;
  saveSpecification(input: {
    executionId: string;
    issueKey: string;
    version: number;
    inputHash: string;
    content: GeneratedSpecification;
    artifacts: Array<{ path: string; contentHash: string; artifactType: string }>;
  }): Promise<void>;
  list(
    filters: Record<string, string | number | undefined>,
  ): Promise<{ items: ExecutionRecord[]; total: number }>;
  findById(id: string): Promise<ExecutionRecord | null>;
  findReviewByInputHash(issueKey: string, inputHash: string): Promise<ExecutionRecord | null>;
}
export interface AuditPort {
  write(input: {
    executionId?: string;
    issueKey?: string;
    correlationId: string;
    action: string;
    status: string;
    metadata?: object;
  }): Promise<void>;
}
export interface DistributedLock {
  token: string;
  release(): Promise<void>;
  renew(): Promise<boolean>;
}
export interface DistributedLockPort {
  acquire(key: string, ttlMs: number): Promise<DistributedLock | null>;
}
export const WEBHOOK_EVENT_REPOSITORY = Symbol('WEBHOOK_EVENT_REPOSITORY');
export const OUTBOX_REPOSITORY = Symbol('OUTBOX_REPOSITORY');
export const EXECUTION_REPOSITORY = Symbol('EXECUTION_REPOSITORY');
export const AUDIT_PORT = Symbol('AUDIT_PORT');
export const DISTRIBUTED_LOCK_PORT = Symbol('DISTRIBUTED_LOCK_PORT');
