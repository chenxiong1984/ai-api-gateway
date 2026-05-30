import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { CurrentUser, type AuthenticatedUser } from '../auth/current-user.decorator';
import { JwtGuard } from '../auth/jwt.guard';
import { PrismaService } from '../prisma/prisma.service';

const pageValue = (value?: string) => Math.max(1, Number.parseInt(value ?? '1', 10) || 1);
const pageSizeValue = (value?: string) => Math.min(100, Math.max(1, Number.parseInt(value ?? '20', 10) || 20));

@Controller('logs')
@UseGuards(JwtGuard)
export class LogsController {
  constructor(private readonly prisma: PrismaService) {}

  @Get('summary')
  async summary(@CurrentUser() user: AuthenticatedUser) {
    const startOfDay = new Date(); startOfDay.setHours(0, 0, 0, 0);
    const where = { userId: user.id, createdAt: { gte: startOfDay } };
    const [requests, cost] = await this.prisma.$transaction([this.prisma.requestLog.count({ where }), this.prisma.requestLog.aggregate({ where, _sum: { cost: true } })]);
    return { todayRequests: requests, todayCost: cost._sum.cost?.toString() ?? '0' };
  }

  @Get()
  async list(@CurrentUser() user: AuthenticatedUser, @Query('page') pageQuery?: string, @Query('pageSize') pageSizeQuery?: string) {
    const page = pageValue(pageQuery);
    const pageSize = pageSizeValue(pageSizeQuery);
    const where = { userId: user.id };
    const [items, total] = await this.prisma.$transaction([
      this.prisma.requestLog.findMany({ where, orderBy: { createdAt: 'desc' }, skip: (page - 1) * pageSize, take: pageSize }),
      this.prisma.requestLog.count({ where })
    ]);
    return { items: items.map((item) => ({ ...item, cost: item.cost.toString(), createdAt: item.createdAt.toISOString() })), pagination: { page, pageSize, total } };
  }
}
