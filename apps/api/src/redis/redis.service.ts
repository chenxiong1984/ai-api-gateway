import { Injectable } from '@nestjs/common';
import { createConnection } from 'net';
import { URL } from 'url';

@Injectable()
export class RedisService {
  private readonly redisUrl = process.env.REDIS_URL ?? '';

  async ping(): Promise<boolean> {
    return (await this.command('PING')) === 'PONG';
  }

  async incrementWithExpiry(key: string, seconds: number): Promise<number> {
    const count = Number(await this.command('INCR', key));
    if (count === 1) await this.command('EXPIRE', key, String(seconds));
    return count;
  }

  private command(...args: string[]): Promise<string> {
    return new Promise((resolve, reject) => {
      const url = new URL(this.redisUrl);
      const socket = createConnection({ host: url.hostname, port: Number(url.port || 6379) });
      let buffer = '';
      const timeoutMs = Number(process.env.REDIS_TIMEOUT_MS ?? 1500);
      const encoded = `*${args.length}\r\n${args.map((arg) => `$${Buffer.byteLength(arg)}\r\n${arg}\r\n`).join('')}`;

      socket.setTimeout(timeoutMs);
      socket.once('connect', () => socket.write(encoded));
      socket.on('data', (chunk) => {
        buffer += chunk.toString('utf8');
        const end = buffer.indexOf('\r\n');
        if (end === -1) return;
        const prefix = buffer[0];
        const value = buffer.slice(1, end);
        socket.end();
        if (prefix === '-') reject(new Error(`Redis command failed: ${value}`));
        else if (prefix === '+' || prefix === ':') resolve(value);
        else reject(new Error('Redis returned an unsupported response.'));
      });
      socket.once('timeout', () => socket.destroy(new Error('Redis connection timed out.')));
      socket.once('error', reject);
    });
  }
}
