import { Controller, Get, NotFoundException, Param } from '@nestjs/common';
import { ModelStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

function serializeModel(model: { slug: string; name: string; description: string | null; contextLength: number; inputPricePer1M: { toString(): string }; outputPricePer1M: { toString(): string }; capabilities: string[]; status: ModelStatus; channels?: { provider: { name: string } }[] }) {
  return {
    id: model.slug,
    slug: model.slug,
    name: model.name,
    description: model.description,
    provider: model.channels?.[0]?.provider.name ?? 'Gateway',
    inputPricePerMillion: Number(model.inputPricePer1M.toString()),
    outputPricePerMillion: Number(model.outputPricePer1M.toString()),
    contextLength: model.contextLength,
    capabilities: model.capabilities,
    status: model.status
  };
}

@Controller('models')
export class ModelsController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  async list() {
    const models = await this.prisma.aiModel.findMany({
      where: { status: ModelStatus.ACTIVE },
      include: { channels: { include: { provider: true }, where: { enabled: true }, take: 1 } },
      orderBy: { slug: 'asc' }
    });
    return models.map(serializeModel);
  }

  @Get(':slug')
  async detail(@Param('slug') slug: string) {
    const model = await this.prisma.aiModel.findUnique({
      where: { slug },
      include: { channels: { include: { provider: true }, where: { enabled: true } } }
    });
    if (!model || model.status !== ModelStatus.ACTIVE) throw new NotFoundException('Model not found');
    return serializeModel(model);
  }
}
