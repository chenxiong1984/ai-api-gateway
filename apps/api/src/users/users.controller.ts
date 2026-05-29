import { Controller, Get, Param } from '@nestjs/common';

@Controller('users')
export class UsersController {
  @Get(':id')
  findOne(@Param('id') id: string) {
    return { id, email: 'demo@example.com', name: 'Demo Team', status: 'ACTIVE', balance: 1286.5 };
  }
}
