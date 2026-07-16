import { Queue, QueueEvents, UnrecoverableError, Worker } from 'bullmq';
import { Redis } from 'ioredis';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { Test, TestingModule } from '@nestjs/testing';
import { RedisLockAdapter } from '../../src/infrastructure/locking/redis-lock.adapter';
import { RedisRateLimiterService } from '../../src/infrastructure/security/redis-rate-limiter.service';
import { DISTRIBUTED_LOCK_PORT } from '../../src/application/ports/repositories.port';
import { startRedis, StartedRedis } from '../containers/redis-test-container';

describe('Redis lock and BullMQ', () => {
  let redisContainer: StartedRedis;
  let redis: Redis;
  let moduleRef: TestingModule;
  let rateLimiter: RedisRateLimiterService;
  let locks: RedisLockAdapter;
  const connections: Array<{ close(): Promise<void> }> = [];
  beforeAll(async () => {
    redisContainer = await startRedis();
    redis = new Redis({
      host: redisContainer.host,
      port: redisContainer.port,
      maxRetriesPerRequest: null,
    });
    moduleRef = await Test.createTestingModule({
      providers: [
        RedisRateLimiterService,
        RedisLockAdapter,
        { provide: Redis, useValue: redis },
        { provide: DISTRIBUTED_LOCK_PORT, useExisting: RedisLockAdapter },
      ],
    }).compile();
    rateLimiter = moduleRef.get(RedisRateLimiterService);
    locks = moduleRef.get(DISTRIBUTED_LOCK_PORT);
  });
  afterAll(async () => {
    await moduleRef.close();
    await Promise.all(connections.map((connection) => connection.close()));
    await redis.quit();
    await redisContainer.container.stop();
  });
  const options = () => ({ host: redisContainer.host, port: redisContainer.port });

  it('resolves the rate limiter and executes eval against real Redis', async () => {
    expect(rateLimiter).toBeDefined();
    await expect(rateLimiter.consume('integration', 'client-1', 1, 60)).resolves.toBe(true);
    await expect(rateLimiter.consume('integration', 'client-1', 1, 60)).resolves.toBe(false);
  });

  it('REDIS-01 and LOCK-01..07 enforce token ownership, renewal and expiry', async () => {
    expect(await redis.ping()).toBe('PONG');
    expect(locks).toBeDefined();
    const first = await locks.acquire('sdd:issue:SFA-142', 150);
    expect(first).not.toBeNull();
    expect(await redis.get('sdd:issue:SFA-142')).toBe(first!.token);
    expect(await locks.acquire('sdd:issue:SFA-142', 150)).toBeNull();
    expect(await first!.renew()).toBe(true);
    await redis.set('sdd:issue:foreign', 'another-token', 'PX', 500);
    const foreign = await locks.acquire('sdd:issue:foreign', 500);
    expect(foreign).toBeNull();
    await first!.release();
    expect(await redis.exists('sdd:issue:SFA-142')).toBe(0);
    expect(await locks.acquire('sdd:issue:SFA-142', 50)).not.toBeNull();
    const oldOwner = await locks.acquire('sdd:issue:ownership', 50);
    await new Promise((resolve) => setTimeout(resolve, 80));
    const newOwner = await locks.acquire('sdd:issue:ownership', 500);
    expect(newOwner).not.toBeNull();
    expect(await oldOwner!.renew()).toBe(false);
    await oldOwner!.release();
    expect(await locks.acquire('sdd:issue:ownership', 500)).toBeNull();
    await newOwner!.release();
    await new Promise((resolve) => setTimeout(resolve, 80));
    expect(await locks.acquire('sdd:issue:SFA-142', 50)).not.toBeNull();
  });

  it('QUEUE-01/02/07 publishes once and preserves correlation ID', async () => {
    const name = `queue-${Date.now()}`;
    const queue = new Queue(name, { connection: options() });
    const events = new QueueEvents(name, { connection: options() });
    const received: string[] = [];
    const worker = new Worker<{ correlationId: string }, void>(
      name,
      (job) => {
        received.push(job.data.correlationId);
        return Promise.resolve();
      },
      { connection: options() },
    );
    connections.push(queue, events, worker);
    await events.waitUntilReady();
    const first = await queue.add('generate', { correlationId: 'corr-1' }, { jobId: 'same-id' });
    const second = await queue.add('generate', { correlationId: 'corr-1' }, { jobId: 'same-id' });
    await first.waitUntilFinished(events, 10_000);
    expect(second.id).toBe(first.id);
    expect(received).toEqual(['corr-1']);
  });

  it('QUEUE-03 retries a transient failure and completes', async () => {
    const name = `retry-${Date.now()}`;
    const queue = new Queue(name, { connection: options() });
    const events = new QueueEvents(name, { connection: options() });
    let attempts = 0;
    const worker = new Worker(
      name,
      () => {
        attempts += 1;
        return attempts === 1 ? Promise.reject(new Error('transient')) : Promise.resolve('ok');
      },
      { connection: options() },
    );
    connections.push(queue, events, worker);
    await events.waitUntilReady();
    const job = await queue.add(
      'retry',
      {},
      { attempts: 2, backoff: { type: 'fixed', delay: 10 } },
    );
    await expect(job.waitUntilFinished(events, 10_000)).resolves.toBe('ok');
    expect(attempts).toBe(2);
  });
  it('QUEUE-04/05 fails an unrecoverable job once and emits failed', async () => {
    const name = `functional-${Date.now()}`;
    const queue = new Queue(name, { connection: options() });
    const events = new QueueEvents(name, { connection: options() });
    let attempts = 0;
    const worker = new Worker(
      name,
      () => {
        attempts += 1;
        return Promise.reject(new UnrecoverableError('functional'));
      },
      { connection: options() },
    );
    connections.push(queue, events, worker);
    await events.waitUntilReady();
    const failed = new Promise<string>((resolve) =>
      events.once('failed', ({ failedReason }) => resolve(failedReason)),
    );
    const job = await queue.add('functional', {}, { attempts: 3 });
    await expect(job.waitUntilFinished(events, 10_000)).rejects.toThrow('functional');
    expect(await failed).toContain('functional');
    expect(attempts).toBe(1);
  });
});
