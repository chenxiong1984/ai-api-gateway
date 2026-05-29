import { Body, Controller, Get, Param, Patch, Post } from '@nestjs/common';

@Controller('api-keys')
export class ApiKeysController {
  @Post()
  create(@Body() body: Record<string, unknown>) {
    return { id: 'key_mock', name: body.name ?? 'Default Key', key: 'ak_mock_created_once', status: 'ACTIVE' };
  }

  @Get()
  list() {
    return [{ id: 'key_1', name: 'Production Gateway', prefix: 'ak_live_8xM2', status: 'ACTIVE' }];
  }

  @Patch(':id/disable')
  disable(@Param('id') id: string) {
    return { id, status: 'DISABLED' };
  }
}
