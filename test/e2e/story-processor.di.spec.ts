import { Test } from '@nestjs/testing';
import { describe, expect, it } from 'vitest';
import {
  ProcessJiraStoryUseCase,
  WORKFLOW_CONFIGURATION,
} from '../../src/application/use-cases/process-jira-story.use-case';
import { GIT_REPOSITORY_PORT } from '../../src/application/ports/git-repository.port';
import { JIRA_PORT } from '../../src/application/ports/jira.port';
import {
  AUDIT_PORT,
  DISTRIBUTED_LOCK_PORT,
  EXECUTION_REPOSITORY,
  WEBHOOK_EVENT_REPOSITORY,
} from '../../src/application/ports/repositories.port';
import { SPECIFICATION_GENERATOR_PORT } from '../../src/application/ports/specification-generator.port';
import { DefinitionOfReadyEvaluator } from '../../src/domain/jira-story/definition-of-ready';
import { StoryProcessor } from '../../src/infrastructure/queue/story.processor';

describe('StoryProcessor dependency composition', () => {
  it('resolves StoryProcessor with its production tokens', async () => {
    const module = await Test.createTestingModule({
      providers: [
        StoryProcessor,
        ProcessJiraStoryUseCase,
        DefinitionOfReadyEvaluator,
        { provide: JIRA_PORT, useValue: {} },
        { provide: GIT_REPOSITORY_PORT, useValue: {} },
        { provide: SPECIFICATION_GENERATOR_PORT, useValue: {} },
        { provide: EXECUTION_REPOSITORY, useValue: {} },
        { provide: DISTRIBUTED_LOCK_PORT, useValue: {} },
        { provide: AUDIT_PORT, useValue: {} },
        {
          provide: WORKFLOW_CONFIGURATION,
          useValue: {
            ready: 'Ready for Spec',
            processing: 'Spec Processing',
            review: 'Spec Review',
            blocked: 'Spec Blocked',
            error: 'Spec Error',
            baseBranch: 'main',
            promptVersion: '1',
            schemaVersion: '1',
            lockTtlMs: 3_000,
            reviewers: [],
          },
        },
        {
          provide: WEBHOOK_EVENT_REPOSITORY,
          useValue: { markProcessed: () => Promise.resolve() },
        },
      ],
    }).compile();

    expect(module.get(StoryProcessor)).toBeDefined();
    expect(module.get(ProcessJiraStoryUseCase)).toBeDefined();
    expect(module.get(DefinitionOfReadyEvaluator)).toBeDefined();
    await module.close();
  });
});
