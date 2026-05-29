import { createHmac, timingSafeEqual } from 'crypto';
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

export interface AccessTokenPayload {
  sub: string;
  email: string;
  exp?: number;
  iat?: number;
}

function base64Url(input: Buffer | string): string {
  return Buffer.from(input).toString('base64url');
}

@Injectable()
export class AppJwtService {
  constructor(private readonly config: ConfigService) {}

  sign(payload: Omit<AccessTokenPayload, 'iat' | 'exp'>): string {
    const now = Math.floor(Date.now() / 1000);
    const fullPayload: AccessTokenPayload = { ...payload, iat: now, exp: now + this.expiresInSeconds() };
    const header = base64Url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
    const body = base64Url(JSON.stringify(fullPayload));
    const signature = this.signature(`${header}.${body}`);
    return `${header}.${body}.${signature}`;
  }

  verify(token: string): AccessTokenPayload {
    const [header, body, signature] = token.split('.');
    if (!header || !body || !signature) throw new UnauthorizedException('Invalid token');
    const expected = this.signature(`${header}.${body}`);
    const actualBuffer = Buffer.from(signature);
    const expectedBuffer = Buffer.from(expected);
    if (actualBuffer.length !== expectedBuffer.length || !timingSafeEqual(actualBuffer, expectedBuffer)) {
      throw new UnauthorizedException('Invalid token');
    }
    const payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as AccessTokenPayload;
    if (!payload.sub || !payload.email || !payload.exp || payload.exp < Math.floor(Date.now() / 1000)) {
      throw new UnauthorizedException('Invalid or expired token');
    }
    return payload;
  }

  private signature(data: string): string {
    return createHmac('sha256', this.getSecret()).update(data).digest('base64url');
  }

  private getSecret(): string {
    return this.config.get<string>('JWT_SECRET') || 'development-only-change-me';
  }

  private expiresInSeconds(): number {
    const value = this.config.get<string>('JWT_EXPIRES_IN') ?? '7d';
    const match = /^(\d+)([dhm])$/.exec(value);
    if (!match) return 7 * 24 * 60 * 60;
    const amount = Number(match[1]);
    const unit = match[2];
    if (unit === 'd') return amount * 24 * 60 * 60;
    if (unit === 'h') return amount * 60 * 60;
    return amount * 60;
  }
}
