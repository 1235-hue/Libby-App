import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { PrismaService } from '../database/prisma.service';

@ApiTags('health')
@Controller('health')
export class HealthController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  @ApiOperation({ summary: 'Check API and database readiness' })
  async check() {
    try {
      await this.prisma.client.execute(
        this.prisma.client.raw.sql`SELECT 1`.affectedCount().build(),
      );
      return { status: 'ok', database: 'ok', timestamp: new Date().toISOString() };
    } catch {
      throw new ServiceUnavailableException({
        status: 'error',
        database: 'unavailable',
        message: 'Database is unavailable',
      });
    }
  }
}
