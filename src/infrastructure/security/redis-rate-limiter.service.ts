import { Inject, Injectable } from '@nestjs/common';
import { Redis } from 'ioredis';

@Injectable()
export class RedisRateLimiterService {
  public constructor(@Inject(Redis) private readonly redis: Redis) {}
  public async consume(
    scope: string,
    identity: string,
    max: number,
    ttlSeconds: number,
  ): Promise<boolean> {
    const safeIdentity = identity.replace(/[^a-zA-Z0-9:._-]/g, '_').slice(0, 128);
    const key = `sdd:rate:${scope}:${safeIdentity}`;
    const count = Number(
      await this.redis.eval(
        "local n=redis.call('incr',KEYS[1]); if n==1 then redis.call('expire',KEYS[1],ARGV[1]) end; return n",
        1,
        key,
        String(ttlSeconds),
      ),
    );
    return count <= max;
  }
}
