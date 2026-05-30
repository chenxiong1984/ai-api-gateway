import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { CurrentUser, type AuthenticatedUser } from '../auth/current-user.decorator';
import { JwtGuard } from '../auth/jwt.guard';
import { PrismaService } from '../prisma/prisma.service';

const pageValue = (value?: string) => Math.max(1, Number.parseInt(value ?? '1', 10) || 1);
const pageSizeValue = (value?: string) => Math.min(100, Math.max(1, Number.parseInt(value ?? '20', 10) || 20));

@UseGuards(JwtGuard)
@Controller('billing')
export class BillingController {
  constructor(private readonly prisma: PrismaService) {}

  @Get('balance')
  async balance(@CurrentUser() user: AuthenticatedUser) {
    const dbUser = await this.prisma.user.findUniqueOrThrow({ where: { id: user.id }, select: { id: true, balance: true } });
    return { userId: dbUser.id, balance: dbUser.balance.toString(), currency: 'CNY' };
  }

  @Get('transactions')
  async transactions(@CurrentUser() user: AuthenticatedUser, @Query('page') pageQuery?: string, @Query('pageSize') pageSizeQuery?: string) {
    const page = pageValue(pageQuery);
    const pageSize = pageSizeValue(pageSizeQuery);
    const where = { userId: user.id };
    const [items, total] = await this.prisma.$transaction([
      this.prisma.balanceTransaction.findMany({ where, orderBy: { createdAt: 'desc' }, skip: (page - 1) * pageSize, take: pageSize }),
      this.prisma.balanceTransaction.count({ where })
    ]);
    return { items: items.map((item) => ({ ...item, amount: item.amount.toString(), balanceAfter: item.balanceAfter.toString(), createdAt: item.createdAt.toISOString() })), pagination: { page, pageSize, total } };
  }
}
