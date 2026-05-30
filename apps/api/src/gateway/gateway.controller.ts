import { Body, Controller, Get, Headers, Post, Req, Res } from '@nestjs/common';
import type { Request, Response } from 'express';
import type { OpenAIChatCompletionRequest } from '@ai-api-gateway/shared';
import { GatewayService, type GatewayPrincipal } from './gateway.service';
import { RateLimitService } from '../rate-limit/rate-limit.service';

function requestId(prefix: string) {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

@Controller('v1')
export class GatewayController {
  constructor(private readonly gateway: GatewayService, private readonly rateLimit: RateLimitService) {}

  @Get('models')
  async models(@Headers('authorization') authorization: string | undefined, @Res() res: Response) {
    const principal = await this.requireApiKey(authorization, res);
    if (!principal) return;
    const started = Date.now();
    const gatewayRequestId = requestId('req');
    const result = await this.gateway.listOpenAiModels();
    await this.gateway.logSuccessfulRequest({ principal, requestId: gatewayRequestId, started });
    return res.json(result);
  }

  @Post('chat/completions')
  async chatCompletions(@Headers('authorization') authorization: string | undefined, @Body() body: OpenAIChatCompletionRequest, @Req() req: Request, @Res() res: Response) {
    const started = Date.now();
    const gatewayRequestId = requestId('chatcmpl');
    const modelSlug = body?.model;
    const [type, key] = authorization?.split(' ') ?? [];

    if (type !== 'Bearer' || !key) {
      const error = this.gateway.missingApiKeyError();
      await this.gateway.logGatewayError({ requestId: gatewayRequestId, modelSlug, started, error });
      return res.status(error.httpStatus).json(this.gateway.toOpenAiError(error));
    }

    const auth = await this.gateway.authenticate(key);
    if (!auth.principal) {
      const error = auth.error ?? this.gateway.missingApiKeyError();
      await this.gateway.logGatewayError({ requestId: gatewayRequestId, modelSlug, started, error });
      return res.status(error.httpStatus).json(this.gateway.toOpenAiError(error));
    }

    const rateLimit = await this.rateLimit.check(auth.principal.apiKeyId, req.ip || req.socket.remoteAddress || 'unknown');
    if (rateLimit.limited) {
      const error = this.gateway.rateLimitError();
      await this.gateway.logGatewayError({ principal: auth.principal, requestId: gatewayRequestId, modelSlug, started, error });
      return res.status(error.httpStatus).json(this.gateway.toOpenAiError(error));
    }

    try {
      const result = await this.gateway.forwardChatCompletion(auth.principal, body, started, gatewayRequestId);
      return res.status(result.httpStatus).json(result.body);
    } catch {
      const error = this.gateway.internalServerError();
      await this.gateway.logGatewayError({ principal: auth.principal, requestId: gatewayRequestId, modelSlug, started, error }).catch(() => undefined);
      return res.status(error.httpStatus).json(this.gateway.toOpenAiError(error));
    }
  }

  private async requireApiKey(authorization: string | undefined, res: Response): Promise<GatewayPrincipal | null> {
    const [type, key] = authorization?.split(' ') ?? [];
    if (type !== 'Bearer' || !key) {
      const error = this.gateway.missingApiKeyError();
      res.status(error.httpStatus).json(this.gateway.toOpenAiError(error));
      return null;
    }
    const auth = await this.gateway.authenticate(key);
    if (!auth.principal) {
      const error = auth.error ?? this.gateway.missingApiKeyError();
      res.status(error.httpStatus).json(this.gateway.toOpenAiError(error));
      return null;
    }
    return auth.principal;
  }
}
