import { Controller, Get } from '@nestjs/common';

@Controller('admin')
export class AdminController {
  @Get()
  overview() {
    return { modules: ['users', 'models', 'providers', 'logs', 'payments'], status: 'placeholder' };
  }
}
