import { Body, Controller, Get, Post } from '@nestjs/common';
import type { OpenAIChatCompletionRequest } from '@ai-api-gateway/shared';
import { mockModels } from '../common/mock-data';

@Controller('v1')
export class GatewayController {
  @Get('models')
  models() {
    return {
      object: 'list',
      data: mockModels.map((model) => ({ id: model.id, object: 'model', created: 1770000000, owned_by: model.provider }))
    };
  }

  @Post('chat/completions')
  chatCompletions(@Body() body: OpenAIChatCompletionRequest) {
    const now = Math.floor(Date.now() / 1000);
    return {
      id: `chatcmpl_mock_${now}`,
      object: 'chat.completion',
      created: now,
      model: body.model ?? 'nova-chat-lite',
      choices: [
        {
          index: 0,
          message: {
            role: 'assistant',
            content: '这是 AI API Gateway Phase 1 的 OpenAI 兼容 mock response。真实供应商转发、扣费和日志写入将在后续阶段实现。'
          },
          finish_reason: 'stop'
        }
      ],
      usage: {
        prompt_tokens: body.messages?.reduce((sum, item) => sum + Math.ceil(String(item.content).length / 4), 0) ?? 0,
        completion_tokens: 36,
        total_tokens: (body.messages?.reduce((sum, item) => sum + Math.ceil(String(item.content).length / 4), 0) ?? 0) + 36
      }
    };
  }
}
