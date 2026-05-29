import { Controller, Get } from '@nestjs/common';

@Controller('logs')
export class LogsController {
  @Get()
  list() {
    return [{ id: 'req_001', model: 'nova-chat-pro', status: 'SUCCESS', inputTokens: 1280, outputTokens: 642, cost: 0.0256, latencyMs: 842, createdAt: new Date().toISOString() }];
  }
}
