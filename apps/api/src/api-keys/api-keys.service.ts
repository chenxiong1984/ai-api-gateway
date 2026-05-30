import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { ApiKeyStatus } from '@prisma/client';
import { apiKeyHash, createLiveApiKey } from '../common/crypto';
import { PrismaService } from '../prisma/prisma.service';

function serializeKey(key: { id: string; name: string; keyPrefix: string; status: ApiKeyStatus; lastUsedAt: Date | null; createdAt: Date; updatedAt: Date }) {
  return {
    id: key.id,
    name: key.name,
    prefix: key.keyPrefix,
    status: key.status,
    lastUsedAt: key.lastUsedAt?.toISOString() ?? null,
    createdAt: key.createdAt.toISOString(),
    updatedAt: key.updatedAt.toISOString()
  };
}

@Injectable()
export class ApiKeysService {
  constructor(private readonly prisma: PrismaService) {}

  async create(userId: string, name?: string) {
    const plainKey = createLiveApiKey();
    const key = await this.prisma.apiKey.create({
      data: {
        userId,
        name: name?.trim() || 'Default API Key',
        keyHash: apiKeyHash(plainKey),
        keyPrefix: `${plainKey.slice(0, 16)}...`
      }
    });
    return { ...serializeKey(key), key: plainKey };
  }

  async list(userId: string) {
    const keys = await this.prisma.apiKey.findMany({ where: { userId }, orderBy: { createdAt: 'desc' } });
    return keys.map(serializeKey);
  }

  async setStatus(userId: string, id: string, status: ApiKeyStatus) {
    const existing = await this.prisma.apiKey.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('API Key not found');
    if (existing.userId !== userId) throw new ForbiddenException('Cannot manage this API Key');
    const key = await this.prisma.apiKey.update({ where: { id }, data: { status } });
    return serializeKey(key);
  }

  async delete(userId: string, id: string) {
    const existing = await this.prisma.apiKey.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('API Key not found');
    if (existing.userId !== userId) throw new ForbiddenException('Cannot delete this API Key');
    await this.prisma.apiKey.delete({ where: { id } });
    return { id, deleted: true };
  }
}
