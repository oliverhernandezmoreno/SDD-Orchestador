import {
  BadRequestException,
  Controller,
  Get,
  Inject,
  NotFoundException,
  Param,
  Query,
  UseGuards,
} from '@nestjs/common';
import { z } from 'zod';
import {
  EXECUTION_REPOSITORY,
  ExecutionRepository,
} from '../../../application/ports/repositories.port';
import { AdminApiKeyGuard } from '../guards/admin-api-key.guard';
const ExecutionQuerySchema = z
  .object({
    issueKey: z
      .string()
      .regex(/^[A-Z][A-Z0-9_]+-\d+$/)
      .optional(),
    projectKey: z
      .string()
      .regex(/^[A-Z][A-Z0-9_]+$/)
      .optional(),
    status: z
      .enum([
        'QUEUED',
        'VALIDATING',
        'BLOCKED',
        'GENERATING',
        'PUBLISHING',
        'REVIEW',
        'FAILED',
        'COMPLETED',
      ])
      .optional(),
    from: z.string().datetime().optional(),
    to: z.string().datetime().optional(),
    page: z.coerce.number().int().min(1).default(1),
    pageSize: z.coerce.number().int().min(1).max(100).default(20),
  })
  .strict();
@Controller()
@UseGuards(AdminApiKeyGuard)
export class ExecutionsController {
  public constructor(
    @Inject(EXECUTION_REPOSITORY) private readonly executions: ExecutionRepository,
  ) {}
  @Get('executions') public list(@Query() query: Record<string, string | undefined>): Promise<{
    items: import('../../../application/ports/repositories.port').ExecutionRecord[];
    total: number;
  }> {
    return this.executions.list(this.parseQuery(query));
  }
  @Get('executions/:id') public async get(@Param('id') id: string): Promise<object> {
    const item = await this.executions.findById(id);
    if (!item) throw new NotFoundException();
    return item;
  }
  @Get('issues/:issueKey/executions') public byIssue(
    @Param('issueKey') issueKey: string,
    @Query() query: Record<string, string | undefined>,
  ): Promise<{
    items: import('../../../application/ports/repositories.port').ExecutionRecord[];
    total: number;
  }> {
    return this.executions.list(this.parseQuery({ ...query, issueKey }));
  }
  private parseQuery(
    query: Record<string, string | undefined>,
  ): Record<string, string | number | undefined> {
    const result = ExecutionQuerySchema.safeParse(query);
    if (!result.success) throw new BadRequestException('Invalid execution filters');
    return result.data;
  }
}
