import { Injectable } from '@nestjs/common';
import { ApiKeyStatus, ModelChannelStatus, ModelStatus, Prisma, ProviderStatus, RequestStatus, UserStatus } from '@prisma/client';
import type { OpenAIChatCompletionRequest } from '@ai-api-gateway/shared';
import { apiKeyHash, decryptProviderSecret, sha256 } from '../common/crypto';
import { PrismaService } from '../prisma/prisma.service';

export interface GatewayPrincipal {
  userId: string;
  apiKeyId: string;
}

export interface GatewayAuthResult {
  principal: GatewayPrincipal | null;
  error?: GatewayError;
}

export interface GatewayError {
  message: string;
  type: string;
  code: string;
  httpStatus: number;
}

export interface GatewayResponse {
  requestId: string;
  httpStatus: number;
  body: unknown;
}

interface ChatUsage {
  prompt_tokens?: number;
  completion_tokens?: number;
  total_tokens?: number;
}

@Injectable()
export class GatewayService {
  constructor(private readonly prisma: PrismaService) {}

  async authenticate(plainKey: string): Promise<GatewayAuthResult> {
    const apiKey = await this.prisma.apiKey.findFirst({
      where: { keyHash: { in: [apiKeyHash(plainKey), sha256(plainKey)] } },
      include: { user: true }
    });

    if (!apiKey) return { principal: null, error: this.error('Invalid API key.', 'invalid_api_key', 401) };
    if (apiKey.status !== ApiKeyStatus.ACTIVE) return { principal: null, error: this.error('API key is disabled.', 'api_key_disabled', 401) };
    if (apiKey.user.status !== UserStatus.ACTIVE) return { principal: null, error: this.error('User is disabled.', 'user_disabled', 403) };
    if (apiKey.user.balance.lte(0)) return { principal: null, error: this.error('Insufficient balance.', 'insufficient_balance', 402) };

    await this.prisma.apiKey.update({ where: { id: apiKey.id }, data: { lastUsedAt: new Date() } });
    return { principal: { userId: apiKey.userId, apiKeyId: apiKey.id } };
  }

  async listOpenAiModels() {
    const models = await this.prisma.aiModel.findMany({
      where: { status: ModelStatus.ACTIVE },
      include: {
        channels: {
          include: { provider: true },
          where: { status: ModelChannelStatus.ACTIVE, provider: { status: ProviderStatus.ACTIVE } },
          orderBy: [{ priority: 'asc' }, { provider: { priority: 'asc' } }],
          take: 1
        }
      },
      orderBy: { slug: 'asc' }
    });
    return {
      object: 'list',
      data: models.map((model) => ({
        id: model.slug,
        object: 'model',
        created: Math.floor(model.createdAt.getTime() / 1000),
        owned_by: model.channels[0]?.provider.name ?? 'ai-api-gateway'
      }))
    };
  }

  async forwardChatCompletion(principal: GatewayPrincipal, body: OpenAIChatCompletionRequest, started: number, requestId: string): Promise<GatewayResponse> {
    const modelSlug = body.model;

    if (body.stream === true) {
      const gatewayError = this.error('Streaming chat completions are not supported in this phase.', 'stream_not_supported', 501, 'invalid_request_error');
      await this.writeRequestLog({ principal, requestId, modelSlug, status: RequestStatus.FAILED, httpStatus: gatewayError.httpStatus, latencyMs: Date.now() - started, errorCode: gatewayError.code, errorMessage: gatewayError.message });
      return { requestId, httpStatus: gatewayError.httpStatus, body: this.toOpenAiError(gatewayError) };
    }

    const model = await this.prisma.aiModel.findUnique({
      where: { slug: modelSlug },
      include: {
        channels: {
          where: { status: ModelChannelStatus.ACTIVE },
          include: { provider: true },
          orderBy: { priority: 'asc' }
        }
      }
    });

    if (!model || model.status !== ModelStatus.ACTIVE) {
      return this.failAndLog({ principal, requestId, started, modelSlug, code: 'model_not_found', message: `Model '${modelSlug}' was not found.`, httpStatus: 404 });
    }

    if (model.channels.length === 0) {
      return this.failAndLog({ principal, requestId, started, modelSlug, modelId: model.id, code: 'channel_not_found', message: `No active channel is configured for model '${modelSlug}'.`, httpStatus: 404 });
    }

    const channel = model.channels.find((item) => item.provider.status === ProviderStatus.ACTIVE);
    if (!channel) {
      return this.failAndLog({ principal, requestId, started, modelSlug, modelId: model.id, code: 'provider_not_found', message: `No active provider is configured for model '${modelSlug}'.`, httpStatus: 404 });
    }

    const upstreamApiKey = channel.provider.apiKey ? decryptProviderSecret(channel.provider.apiKey).trim() : '';
    if (!upstreamApiKey) {
      return this.failAndLog({ principal, requestId, started, modelSlug, modelId: model.id, channelId: channel.id, providerId: channel.providerId, code: 'provider_not_found', message: `Provider '${channel.provider.name}' does not have an API key configured.`, httpStatus: 404 });
    }

    const upstreamBody = { ...body, model: channel.upstreamModelName };
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), channel.provider.timeoutMs);

    try {
      const upstreamResponse = await fetch(this.joinUrl(channel.provider.baseUrl, '/v1/chat/completions'), {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${upstreamApiKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(upstreamBody),
        signal: controller.signal
      });

      const responseBody = await this.readUpstreamBody(upstreamResponse);
      const latencyMs = Date.now() - started;

      if (!upstreamResponse.ok) {
        const errorMessage = this.extractUpstreamErrorMessage(responseBody, upstreamResponse.statusText);
        await this.writeRequestLog({ principal, requestId, modelId: model.id, modelSlug, providerId: channel.providerId, channelId: channel.id, status: RequestStatus.FAILED, httpStatus: upstreamResponse.status, latencyMs, errorCode: 'upstream_error', errorMessage });
        return { requestId, httpStatus: upstreamResponse.status, body: this.toOpenAiError(this.error(errorMessage, 'upstream_error', upstreamResponse.status)) };
      }

      const usage = this.extractUsage(responseBody);
      const inputTokens = usage.prompt_tokens ?? 0;
      const outputTokens = usage.completion_tokens ?? 0;
      const totalTokens = usage.total_tokens ?? inputTokens + outputTokens;
      const cost = this.calculateCost(inputTokens, outputTokens, model.inputPricePer1M, model.outputPricePer1M);

      await this.prisma.$transaction(async (tx) => {
        let balanceAfter: Prisma.Decimal | null = null;
        if (cost.gt(0)) {
          const user = await tx.user.update({
            where: { id: principal.userId },
            data: { balance: { decrement: cost } },
            select: { balance: true }
          });
          balanceAfter = user.balance;
          await tx.balanceTransaction.create({
            data: {
              userId: principal.userId,
              type: 'CONSUME',
              amount: cost.mul(-1),
              balanceAfter,
              description: `Chat completion ${requestId} for ${modelSlug}`
            }
          });
        }

        await tx.requestLog.create({
          data: {
            requestId,
            userId: principal.userId,
            apiKeyId: principal.apiKeyId,
            modelId: model.id,
            modelSlug,
            providerId: channel.providerId,
            channelId: channel.id,
            status: RequestStatus.SUCCESS,
            httpStatus: upstreamResponse.status,
            inputTokens,
            outputTokens,
            totalTokens,
            cost,
            latencyMs
          }
        });
      });

      return { requestId, httpStatus: upstreamResponse.status, body: responseBody };
    } catch (error) {
      const isTimeout = error instanceof Error && error.name === 'AbortError';
      const gatewayError = isTimeout ? this.error('Upstream request timed out.', 'upstream_timeout', 504) : this.error('Upstream request failed.', 'upstream_error', 502);
      await this.writeRequestLog({ principal, requestId, modelId: model.id, modelSlug, providerId: channel.providerId, channelId: channel.id, status: RequestStatus.FAILED, httpStatus: gatewayError.httpStatus, latencyMs: Date.now() - started, errorCode: gatewayError.code, errorMessage: gatewayError.message });
      return { requestId, httpStatus: gatewayError.httpStatus, body: this.toOpenAiError(gatewayError) };
    } finally {
      clearTimeout(timeout);
    }
  }

  async logGatewayError(input: { principal?: GatewayPrincipal | null; requestId: string; modelSlug?: string; started: number; error: GatewayError }) {
    await this.writeRequestLog({ principal: input.principal ?? null, requestId: input.requestId, modelSlug: input.modelSlug, status: RequestStatus.FAILED, httpStatus: input.error.httpStatus, latencyMs: Date.now() - input.started, errorCode: input.error.code, errorMessage: input.error.message });
  }

  async logSuccessfulRequest(input: { principal: GatewayPrincipal; requestId: string; modelSlug?: string; started: number; httpStatus?: number }) {
    await this.writeRequestLog({ principal: input.principal, requestId: input.requestId, modelSlug: input.modelSlug, status: RequestStatus.SUCCESS, httpStatus: input.httpStatus ?? 200, latencyMs: Date.now() - input.started });
  }

  toOpenAiError(error: GatewayError) {
    return { error: { message: error.message, type: error.type, param: null, code: error.code } };
  }

  missingApiKeyError(): GatewayError {
    return this.error('Missing API key. Provide Authorization: Bearer sk-live-...', 'invalid_api_key', 401);
  }

  rateLimitError(): GatewayError {
    return this.error('Rate limit exceeded. Please retry later.', 'rate_limit_exceeded', 429, 'rate_limit_error');
  }

  internalServerError(): GatewayError {
    return this.error('Internal server error.', 'internal_server_error', 500, 'server_error');
  }

  estimatePromptTokens(body: OpenAIChatCompletionRequest): number {
    return body.messages?.reduce((sum, item) => sum + Math.ceil(String(item.content).length / 4), 0) ?? 0;
  }

  private async failAndLog(input: { principal: GatewayPrincipal; requestId: string; started: number; modelSlug?: string; modelId?: string; providerId?: string; channelId?: string; code: string; message: string; httpStatus: number }) {
    const gatewayError = this.error(input.message, input.code, input.httpStatus);
    await this.writeRequestLog({ principal: input.principal, requestId: input.requestId, modelId: input.modelId, modelSlug: input.modelSlug, providerId: input.providerId, channelId: input.channelId, status: RequestStatus.FAILED, httpStatus: input.httpStatus, latencyMs: Date.now() - input.started, errorCode: input.code, errorMessage: input.message });
    return { requestId: input.requestId, httpStatus: input.httpStatus, body: this.toOpenAiError(gatewayError) };
  }

  private async writeRequestLog(input: { principal?: GatewayPrincipal | null; requestId: string; modelId?: string; modelSlug?: string; providerId?: string; channelId?: string; status: RequestStatus; httpStatus: number; inputTokens?: number; outputTokens?: number; totalTokens?: number; cost?: Prisma.Decimal; latencyMs?: number; errorCode?: string; errorMessage?: string }) {
    const model = !input.modelId && input.modelSlug ? await this.prisma.aiModel.findUnique({ where: { slug: input.modelSlug }, select: { id: true } }) : null;
    await this.prisma.requestLog.create({
      data: {
        requestId: input.requestId,
        userId: input.principal?.userId,
        apiKeyId: input.principal?.apiKeyId,
        modelId: input.modelId ?? model?.id,
        modelSlug: input.modelSlug,
        providerId: input.providerId,
        channelId: input.channelId,
        status: input.status,
        httpStatus: input.httpStatus,
        inputTokens: input.inputTokens ?? 0,
        outputTokens: input.outputTokens ?? 0,
        totalTokens: input.totalTokens ?? 0,
        cost: input.cost ?? new Prisma.Decimal(0),
        latencyMs: input.latencyMs ?? 0,
        errorCode: input.errorCode,
        errorMessage: input.errorMessage
      }
    });
  }

  private calculateCost(inputTokens: number, outputTokens: number, inputPrice: Prisma.Decimal, outputPrice: Prisma.Decimal) {
    return new Prisma.Decimal(inputTokens).div(1_000_000).mul(inputPrice).plus(new Prisma.Decimal(outputTokens).div(1_000_000).mul(outputPrice));
  }

  private extractUsage(body: unknown): ChatUsage {
    if (this.isRecord(body) && this.isRecord(body.usage)) return body.usage as ChatUsage;
    return {};
  }

  private extractUpstreamErrorMessage(body: unknown, fallback: string) {
    if (this.isRecord(body) && this.isRecord(body.error) && typeof body.error.message === 'string') return body.error.message;
    return fallback || 'Upstream provider returned an error.';
  }

  private async readUpstreamBody(response: Response) {
    const text = await response.text();
    if (!text) return {};
    try {
      return JSON.parse(text) as unknown;
    } catch {
      return { message: text };
    }
  }

  private joinUrl(baseUrl: string, path: string) {
    return `${baseUrl.replace(/\/+$/, '')}${path}`;
  }

  private error(message: string, code: string, httpStatus: number, type = 'invalid_request_error'): GatewayError {
    return { message, code, httpStatus, type };
  }

  private isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null;
  }
}
