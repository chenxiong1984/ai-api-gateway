import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import type { Request } from 'express';
import { UserStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { AppJwtService } from './jwt.service';
import type { AuthenticatedRequest } from './current-user.decorator';

@Injectable()
export class JwtGuard implements CanActivate {
  constructor(private readonly jwt: AppJwtService, private readonly prisma: PrismaService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<Request>();
    const token = this.extractBearerToken(request.headers.authorization);
    const payload = this.jwt.verify(token);
    const user = await this.prisma.user.findUnique({ where: { id: payload.sub } });
    if (!user || user.status !== UserStatus.ACTIVE) {
      throw new UnauthorizedException('User is disabled or does not exist');
    }
    (request as AuthenticatedRequest).user = {
      id: user.id,
      email: user.email,
      name: user.name,
      status: user.status,
      role: user.role,
      groupId: user.groupId
    };
    return true;
  }

  private extractBearerToken(header: string | string[] | undefined): string {
    const value = Array.isArray(header) ? header[0] : header;
    const [type, token] = value?.split(' ') ?? [];
    if (type !== 'Bearer' || !token) throw new UnauthorizedException('Missing bearer token');
    return token;
  }
}
