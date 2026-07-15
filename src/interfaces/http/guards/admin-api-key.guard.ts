import {
  CanActivate,
  ExecutionContext,
  Injectable,
  HttpException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { timingSafeEqual } from 'node:crypto';
import { Request } from 'express';
import { RedisRateLimiterService } from '../../../infrastructure/security/redis-rate-limiter.service';
@Injectable()
export class AdminApiKeyGuard implements CanActivate {
  public constructor(
    private readonly config: ConfigService,
    private readonly rateLimiter: RedisRateLimiterService,
  ) {}
  public async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<Request>();
    const supplied = Buffer.from(String(request.headers['x-api-key'] ?? ''));
    const expected = Buffer.from(this.config.getOrThrow<string>('ADMIN_API_KEY'));
    if (supplied.length !== expected.length || !timingSafeEqual(supplied, expected))
      throw new UnauthorizedException();
    if (!(await this.rateLimiter.consume('admin', request.ip || 'unknown', 60, 60)))
      throw new HttpException('Admin API rate limit exceeded', 429);
    return true;
  }
}
