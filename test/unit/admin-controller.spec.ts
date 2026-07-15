import { BadRequestException, NotFoundException } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import { ExecutionRepository } from '../../src/application/ports/repositories.port';
import { ExecutionsController } from '../../src/interfaces/http/controllers/executions.controller';

describe('admin execution queries', () => {
  let captured: Record<string, string | number | undefined> = {};
  const repository = {
    list: (filters: Record<string, string | number | undefined>) => {
      captured = filters;
      return Promise.resolve({ items: [], total: 0 });
    },
    findById: (id: string) =>
      Promise.resolve(
        id === 'known'
          ? { id, issueKey: 'SFA-142', projectKey: 'SFA', eventId: 'e', status: 'QUEUED' as const }
          : null,
      ),
  } as unknown as ExecutionRepository;
  const controller = new ExecutionsController(repository);
  it('ADMIN-03 applies safe defaults', async () => {
    await controller.list({});
    expect(captured).toMatchObject({ page: 1, pageSize: 20 });
  });
  it('ADMIN-05 rejects excessive page size', () =>
    expect(() => controller.list({ pageSize: '101' })).toThrow(BadRequestException));
  it('ADMIN-06 rejects invalid filters', () =>
    expect(() => controller.list({ status: 'ROOT' })).toThrow(BadRequestException));
  it('ADMIN-07 returns not found', async () =>
    expect(controller.get('missing')).rejects.toBeInstanceOf(NotFoundException));
});
