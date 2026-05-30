import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { RedisService } from '../redis/redis.service';

@Controller('health')
export class HealthController {
  constructor(private readonly prisma: PrismaService, private readonly redis: RedisService) {}

  @Get()
  process() {
    return this.response({ api: 'ok' });
  }

  @Get('db')
  async database() {
    try {
      await this.prisma.$queryRaw`SELECT 1`;
      return this.response({ db: 'ok' });
    } catch {
      throw new ServiceUnavailableException(this.response({ db: 'unavailable' }, 'error'));
    }
  }

  @Get('redis')
  async redisConnection() {
    try {
      await this.redis.ping();
      return this.response({ redis: 'ok' });
    } catch {
      throw new ServiceUnavailableException(this.response({ redis: 'unavailable' }, 'error'));
    }
  }

  private response(services: Record<string, string>, status = 'ok') {
    return { status, timestamp: new Date().toISOString(), services };
  }
}
