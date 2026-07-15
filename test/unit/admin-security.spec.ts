import { ConfigService } from '@nestjs/config';
import { ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import { AdminApiKeyGuard } from '../../src/interfaces/http/guards/admin-api-key.guard';

describe('admin API guard', () => {
  const context = (key?: string) =>
    ({
      switchToHttp: () => ({
        getRequest: () => ({ headers: key ? { 'x-api-key': key } : {}, ip: '127.0.0.1' }),
      }),
    }) as ExecutionContext;
  const guard = (allowed = true) =>
    new AdminApiKeyGuard(
      { getOrThrow: () => 'valid-admin-key-123' } as unknown as ConfigService,
      { consume: () => Promise.resolve(allowed) } as never,
    );
  it('ADMIN-01 rejects a missing API key', async () =>
    expect(guard().canActivate(context())).rejects.toBeInstanceOf(UnauthorizedException));
  it('ADMIN-02 rejects an incorrect API key', async () =>
    expect(guard().canActivate(context('wrong'))).rejects.toBeInstanceOf(UnauthorizedException));
  it('ADMIN-03 accepts a valid API key', async () =>
    expect(guard().canActivate(context('valid-admin-key-123'))).resolves.toBe(true));
});
