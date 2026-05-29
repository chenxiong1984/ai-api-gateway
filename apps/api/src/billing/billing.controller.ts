import { Controller, Get } from '@nestjs/common';

@Controller('billing')
export class BillingController {
  @Get('balance')
  balance() {
    return { userId: 'user_mock', balance: 1286.5, currency: 'CNY' };
  }

  @Get('transactions')
  transactions() {
    return [{ id: 'txn_1', type: 'CONSUME', amount: -0.0256, description: 'Mock chat completion', createdAt: new Date().toISOString() }];
  }
}
