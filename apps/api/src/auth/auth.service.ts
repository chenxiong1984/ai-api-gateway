import { BadRequestException, ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import { compare, hash } from 'bcryptjs';
import { UserRole, UserStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { AppJwtService } from './jwt.service';

interface RegisterBody {
  email?: string;
  password?: string;
  name?: string;
}

interface LoginBody {
  email?: string;
  password?: string;
}

function publicUser(user: { id: string; email: string; name: string | null; status: UserStatus; role: UserRole; groupId: string | null; createdAt: Date }) {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    status: user.status,
    role: user.role,
    groupId: user.groupId,
    createdAt: user.createdAt.toISOString()
  };
}

@Injectable()
export class AuthService {
  constructor(private readonly prisma: PrismaService, private readonly jwt: AppJwtService) {}

  async register(body: RegisterBody) {
    const email = this.normalizeEmail(body.email);
    const password = this.requirePassword(body.password);
    const exists = await this.prisma.user.findUnique({ where: { email } });
    if (exists) throw new ConflictException('Email already registered');
    const group = await this.prisma.userGroup.findFirst({ orderBy: { createdAt: 'asc' } });
    const user = await this.prisma.user.create({
      data: {
        email,
        name: body.name?.trim() || null,
        passwordHash: await hash(password, 12),
        groupId: group?.id
      }
    });
    return this.authResponse(user);
  }

  async login(body: LoginBody) {
    const email = this.normalizeEmail(body.email);
    const password = this.requirePassword(body.password);
    const user = await this.prisma.user.findUnique({ where: { email } });
    if (!user || !user.passwordHash) throw new UnauthorizedException('Invalid email or password');
    if (user.status !== UserStatus.ACTIVE) throw new UnauthorizedException('User is disabled');
    const ok = await compare(password, user.passwordHash);
    if (!ok) throw new UnauthorizedException('Invalid email or password');
    return this.authResponse(user);
  }

  private authResponse(user: { id: string; email: string; name: string | null; status: UserStatus; role: UserRole; groupId: string | null; createdAt: Date }) {
    return {
      user: publicUser(user),
      jwt: {
        accessToken: this.jwt.sign({ sub: user.id, email: user.email }),
        tokenType: 'Bearer',
        expiresIn: '7d'
      }
    };
  }

  private normalizeEmail(email: string | undefined): string {
    const value = email?.trim().toLowerCase();
    if (!value || !/^\S+@\S+\.\S+$/.test(value)) throw new BadRequestException('Valid email is required');
    return value;
  }

  private requirePassword(password: string | undefined): string {
    if (!password || password.length < 8) throw new BadRequestException('Password must be at least 8 characters');
    return password;
  }
}
