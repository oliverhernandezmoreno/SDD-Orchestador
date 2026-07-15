import { describe, expect, it } from 'vitest';
import { retryDecision } from '../../src/shared/http/retry-policy';
import {
  ExternalServiceHttpError,
  ExternalServiceRateLimitError,
  ExternalServiceTimeoutError,
  JiraIssueNotFoundError,
} from '../../src/shared/errors/app.error';

describe('central retry policy', () => {
  it.each([
    [new ExternalServiceTimeoutError('jira'), true],
    [new ExternalServiceRateLimitError('jira'), true],
    [new ExternalServiceHttpError('jira', 503, true), true],
    [new ExternalServiceHttpError('jira', 400, false), false],
    [new JiraIssueNotFoundError('SFA-404'), false],
    [new Error('unknown'), false],
  ])('classifies %s as retriable=%s', (error, retriable) => {
    expect(retryDecision(error, 1_000).retriable).toBe(retriable);
  });
});
