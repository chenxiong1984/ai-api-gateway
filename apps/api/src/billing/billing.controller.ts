import { Controller, Get, UseGuards } from '@nestjs/common';
import { CurrentUser, type AuthenticatedUser } from '../auth/current-user.decorator';
import { JwtGuard } from '../auth/jwt.guard';
import { PrismaService } from '../prisma/prisma.service';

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
  async transactions(@CurrentUser() user: AuthenticatedUser) {
    const rows = await this.prisma.balanceTransaction.findMany({ where: { userId: user.id }, orderBy: { createdAt: 'desc' }, take: 100 });
    return rows.map((item) => ({
      id: item.id,
      type: item.type,
      amount: item.amount.toString(),
      balanceAfter: item.balanceAfter.toString(),
      description: item.description,
      createdAt: item.createdAt.toISOString()
    }));
  }
}
