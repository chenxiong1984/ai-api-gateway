import { Body, Controller, Get, Headers, Post, Res } from '@nestjs/common';
import type { Response } from 'express';
import { RequestStatus } from '@prisma/client';
import type { OpenAIChatCompletionRequest } from '@ai-api-gateway/shared';
import { GatewayService, type GatewayPrincipal } from './gateway.service';

function openAiError(message: string, code: string) {
  return { error: { message, type: 'invalid_request_error', param: null, code } };
}

@Controller('v1')
export class GatewayController {
  constructor(private readonly gateway: GatewayService) {}

  @Get('models')
  async models(@Headers('authorization') authorization: string | undefined, @Res() res: Response) {
    const principal = await this.requireApiKey(authorization, res);
    if (!principal) return;
    const started = Date.now();
    const requestId = `req_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const result = await this.gateway.listOpenAiModels();
    await this.gateway.logRequest({ principal, requestId, status: RequestStatus.SUCCESS, latencyMs: Date.now() - started });
    return res.json(result);
  }

  @Post('chat/completions')
  async chatCompletions(@Headers('authorization') authorization: string | undefined, @Body() body: OpenAIChatCompletionRequest, @Res() res: Response) {
    const principal = await this.requireApiKey(authorization, res);
    if (!principal) return;
    const started = Date.now();
    const now = Math.floor(Date.now() / 1000);
    const requestId = `chatcmpl_mock_${now}_${Math.random().toString(36).slice(2, 8)}`;
    const promptTokens = this.gateway.estimatePromptTokens(body);
    const completionTokens = 36;
    const response = {
      id: requestId,
      object: 'chat.completion',
      created: now,
      model: body.model || 'gpt-4o-mini',
      choices: [
        {
          index: 0,
          message: { role: 'assistant', content: '这是 AI API Gateway Phase 2 的 OpenAI 兼容 mock response。真实供应商转发、扣费和支付将在后续阶段实现。' },
          finish_reason: 'stop'
        }
      ],
      usage: { prompt_tokens: promptTokens, completion_tokens: completionTokens, total_tokens: promptTokens + completionTokens }
    };
    await this.gateway.logRequest({ principal, requestId, modelSlug: response.model, status: RequestStatus.SUCCESS, inputTokens: promptTokens, outputTokens: completionTokens, latencyMs: Date.now() - started });
    return res.json(response);
  }

  private async requireApiKey(authorization: string | undefined, res: Response): Promise<GatewayPrincipal | null> {
    const [type, key] = authorization?.split(' ') ?? [];
    if (type !== 'Bearer' || !key) {
      res.status(401).json(openAiError('Missing API key. Provide Authorization: Bearer sk-live-...', 'missing_api_key'));
      return null;
    }
    const principal = await this.gateway.authenticate(key);
    if (!principal) {
      res.status(401).json(openAiError('Invalid or disabled API key.', 'invalid_api_key'));
      return null;
    }
    return principal;
  }
}
