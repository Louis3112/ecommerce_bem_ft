import { Controller, Get, Inject } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { sql } from 'drizzle-orm';
import { Public } from '@/shared/auth/auth.decorators.js';
import { ApiDataResponse } from '@/shared/http/response.decorators.js';
import { ApiException } from '@/shared/http/exception.js';
import type { Database } from '@/platform/database/database.tokens.js';
import { DATABASE } from '@/platform/database/database.tokens.js';
import { HealthDto } from './health.dto.js';

const startedAt = Date.now();

/**
 * Two checks with different meanings, both public and both outside the auth
 * guard on purpose:
 */
@ApiTags('health')
@Controller('health')
export class HealthController {
  constructor(@Inject(DATABASE) private readonly db: Database) {}

  @Get()
  @Public()
  @ApiOperation({ summary: 'Liveness: the process is up' })
  @ApiDataResponse(HealthDto, { description: 'Process is running' })
  liveness(): HealthDto {
    return {
      status: 'ok',
      uptimeSeconds: Math.round((Date.now() - startedAt) / 1000),
      timestamp: new Date().toISOString(),
    };
  }

  @Get('ready')
  @Public()
  @ApiOperation({
    summary: 'Readiness: the database answers',
    description:
      'Answers 503 when the database is unreachable, so a load balancer can stop sending traffic.',
  })
  @ApiDataResponse(HealthDto, { description: 'Database answered' })
  async readiness(): Promise<HealthDto> {
    try {
      await this.db.execute(sql`select 1`);
    } catch (error) {
      throw ApiException.serviceUnavailable(
        `Database is unreachable: ${(error as Error).message}`,
      );
    }

    return {
      status: 'ok',
      uptimeSeconds: Math.round((Date.now() - startedAt) / 1000),
      timestamp: new Date().toISOString(),
    };
  }
}
