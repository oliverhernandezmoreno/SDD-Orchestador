import { Controller, Get } from '@nestjs/common';
import { PrismaService } from '../infrastructure/persistence/prisma.service';
import { Redis } from 'ioredis';
@Controller('health')
export class HealthController {
  public constructor(
    private readonly prisma: PrismaService,
    private readonly redis: Redis,
  ) {}
  @Get() public health(): object {
    return { status: 'ok' };
  }
  @Get('live') public live(): object {
    return { status: 'ok' };
  }
  @Get('ready') public async ready(): Promise<object> {
    await Promise.all([this.prisma.$queryRaw`SELECT 1`, this.redis.ping()]);
    return { status: 'ready', checks: { postgres: 'up', redis: 'up' } };
  }
}
