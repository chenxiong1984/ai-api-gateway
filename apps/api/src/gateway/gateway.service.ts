import { Injectable } from '@nestjs/common';
import { ApiKeyStatus, ModelStatus, RequestStatus, UserStatus } from '@prisma/client';
import type { OpenAIChatCompletionRequest } from '@ai-api-gateway/shared';
import { sha256 } from '../common/crypto';
import { PrismaService } from '../prisma/prisma.service';

export interface GatewayPrincipal {
  userId: string;
  apiKeyId: string;
}

@Injectable()
export class GatewayService {
  constructor(private readonly prisma: PrismaService) {}

  async authenticate(plainKey: string): Promise<GatewayPrincipal | null> {
    const apiKey = await this.prisma.apiKey.findUnique({ where: { keyHash: sha256(plainKey) }, include: { user: true } });
    if (!apiKey || apiKey.status !== ApiKeyStatus.ACTIVE || apiKey.user.status !== UserStatus.ACTIVE) return null;
    await this.prisma.apiKey.update({ where: { id: apiKey.id }, data: { lastUsedAt: new Date() } });
    return { userId: apiKey.userId, apiKeyId: apiKey.id };
  }

  async listOpenAiModels() {
    const models = await this.prisma.aiModel.findMany({
      where: { status: ModelStatus.ACTIVE },
      include: { channels: { include: { provider: true }, where: { enabled: true }, take: 1 } },
      orderBy: { slug: 'asc' }
    });
    return { object: 'list', data: models.map((model) => ({ id: model.slug, object: 'model', created: Math.floor(model.createdAt.getTime() / 1000), owned_by: model.channels[0]?.provider.name ?? 'ai-api-gateway' })) };
  }

  async logRequest(input: { principal: GatewayPrincipal; modelSlug?: string; requestId: string; status: RequestStatus; inputTokens?: number; outputTokens?: number; latencyMs?: number; errorMessage?: string }) {
    const model = input.modelSlug ? await this.prisma.aiModel.findUnique({ where: { slug: input.modelSlug }, select: { id: true } }) : null;
    await this.prisma.requestLog.create({
      data: {
        requestId: input.requestId,
        userId: input.principal.userId,
        apiKeyId: input.principal.apiKeyId,
        modelId: model?.id,
        status: input.status,
        inputTokens: input.inputTokens ?? 0,
        outputTokens: input.outputTokens ?? 0,
        latencyMs: input.latencyMs ?? 0,
        errorMessage: input.errorMessage
      }
    });
  }

  estimatePromptTokens(body: OpenAIChatCompletionRequest): number {
    return body.messages?.reduce((sum, item) => sum + Math.ceil(String(item.content).length / 4), 0) ?? 0;
  }
}
