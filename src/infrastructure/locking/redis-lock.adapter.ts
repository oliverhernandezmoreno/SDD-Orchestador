import { Inject, Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { Redis } from 'ioredis';
import { DistributedLock, DistributedLockPort } from '../../application/ports/repositories.port';
@Injectable()
export class RedisLockAdapter implements DistributedLockPort {
  public constructor(@Inject(Redis) private readonly redis: Redis) {}
  public async acquire(key: string, ttlMs: number): Promise<DistributedLock | null> {
    const token = randomUUID();
    const acquired = await this.redis.set(key, token, 'PX', ttlMs, 'NX');
    if (!acquired) return null;
    return {
      token,
      renew: async () =>
        Number(
          await this.redis.eval(
            "if redis.call('get',KEYS[1])==ARGV[1] then return redis.call('pexpire',KEYS[1],ARGV[2]) else return 0 end",
            1,
            key,
            token,
            String(ttlMs),
          ),
        ) === 1,
      release: async () => {
        await this.redis.eval(
          "if redis.call('get',KEYS[1])==ARGV[1] then return redis.call('del',KEYS[1]) else return 0 end",
          1,
          key,
          token,
        );
      },
    };
  }
}
