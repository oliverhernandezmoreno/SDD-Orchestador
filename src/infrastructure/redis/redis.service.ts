import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { Redis, RedisOptions } from 'ioredis';

@Injectable()
export class RedisService extends Redis implements OnModuleDestroy {
  public constructor(options: RedisOptions) {
    super(options);
  }

  public async onModuleDestroy(): Promise<void> {
    await this.quit();
  }
}
