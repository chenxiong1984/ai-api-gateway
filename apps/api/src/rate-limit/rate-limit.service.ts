import { Injectable, Logger } from '@nestjs/common';
import { RedisService } from '../redis/redis.service';

interface MemoryCounter { count: number; expiresAt: number }

@Injectable()
export class RateLimitService {
  private readonly logger = new Logger(RateLimitService.name);
  private readonly memoryCounters = new Map<string, MemoryCounter>();
  private warnedAboutFallback = false;

  constructor(private readonly redis: RedisService) {}

  async check(apiKeyId: string, ip: string): Promise<{ limited: boolean }> {
    const minute = Math.floor(Date.now() / 60_000);
    const apiKeyLimit = this.positiveInteger('RATE_LIMIT_API_KEY_RPM', 60);
    const ipLimit = this.positiveInteger('RATE_LIMIT_IP_RPM', 120);
    const [apiKeyCount, ipCount] = await Promise.all([
      this.increment(`rate-limit:api-key:${apiKeyId}:${minute}`),
      this.increment(`rate-limit:ip:${ip}:${minute}`)
    ]);
    return { limited: apiKeyCount > apiKeyLimit || ipCount > ipLimit };
  }

  private async increment(key: string): Promise<number> {
    try {
      return await this.redis.incrementWithExpiry(key, 90);
    } catch {
      if (!this.warnedAboutFallback) {
        this.logger.warn('Redis unavailable for rate limiting; using per-process in-memory fallback.');
        this.warnedAboutFallback = true;
      }
      return this.incrementMemory(key);
    }
  }

  private incrementMemory(key: string): number {
    const now = Date.now();
    const current = this.memoryCounters.get(key);
    if (!current || current.expiresAt <= now) {
      this.memoryCounters.set(key, { count: 1, expiresAt: now + 90_000 });
      this.pruneExpired(now);
      return 1;
    }
    current.count += 1;
    return current.count;
  }

  private pruneExpired(now: number) {
    if (this.memoryCounters.size < 1_000) return;
    for (const [key, counter] of this.memoryCounters) {
      if (counter.expiresAt <= now) this.memoryCounters.delete(key);
    }
  }

  private positiveInteger(name: string, fallback: number): number {
    const value = Number(process.env[name] ?? fallback);
    return Number.isInteger(value) && value > 0 ? value : fallback;
  }
}
