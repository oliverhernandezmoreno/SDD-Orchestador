import { describe, expect, it } from 'vitest';
import { OutboxRepository } from '../../src/application/ports/repositories.port';
import { OutboxDispatcherService } from '../../src/infrastructure/queue/outbox-dispatcher.service';

describe('outbox dispatcher recovery', () => {
  it('OUTBOX-02 leaves an event pending when Redis publication fails', async () => {
    const pending: string[] = [];
    const repository = {
      claimPending: () =>
        Promise.resolve([{ id: 'outbox-1', payload: { eventId: 'event-1' }, attempts: 1 }]),
      markProcessed: () => Promise.resolve(),
      markPending: (id: string) => {
        pending.push(id);
        return Promise.resolve();
      },
    } as OutboxRepository;
    const dispatcher = new OutboxDispatcherService(repository, {
      add: () => Promise.reject(new Error('redis down')),
    } as never);
    await expect(dispatcher.dispatchPending()).resolves.toBe(0);
    expect(pending).toEqual(['outbox-1']);
  });
  it('OUTBOX-03 marks successfully published events processed', async () => {
    const processed: string[] = [];
    const repository = {
      claimPending: () =>
        Promise.resolve([{ id: 'outbox-1', payload: { eventId: 'event-1' }, attempts: 1 }]),
      markProcessed: (id: string) => {
        processed.push(id);
        return Promise.resolve();
      },
      markPending: () => Promise.resolve(),
    } as OutboxRepository;
    const dispatcher = new OutboxDispatcherService(repository, {
      add: () => Promise.resolve({}),
    } as never);
    await expect(dispatcher.dispatchPending()).resolves.toBe(1);
    expect(processed).toEqual(['outbox-1']);
  });
});
