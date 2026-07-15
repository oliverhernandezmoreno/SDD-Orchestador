import { AppError } from '../errors/app.error';

export interface RetryDecision {
  retriable: boolean;
  delayMs?: number;
  reason: string;
}

export function retryDecision(error: unknown, retryAfterMs?: number): RetryDecision {
  if (error instanceof AppError) {
    return {
      retriable: error.retriable,
      delayMs: error.retriable ? retryAfterMs : undefined,
      reason: error.code,
    };
  }
  return { retriable: false, reason: 'UNCLASSIFIED_ERROR' };
}
