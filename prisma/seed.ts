import { PrismaClient } from '@prisma/client';
import { hash } from 'bcryptjs';
import { encryptProviderSecret } from '../apps/api/src/common/crypto';

const prisma = new PrismaClient();

async function main() {
  const group = await prisma.userGroup.upsert({
    where: { name: 'Default' },
    update: { description: 'Default user group', rateLimit: 60, discount: '1.0' },
    create: { name: 'Default', description: 'Default user group', rateLimit: 60, discount: '1.0' }
  });

  await prisma.user.upsert({
    where: { email: 'admin@example.com' },
    update: { name: 'Admin', role: 'ADMIN', status: 'ACTIVE', groupId: group.id },
    create: {
      email: 'admin@example.com',
      name: 'Admin',
      role: 'ADMIN',
      passwordHash: await hash('Admin123456', 12),
      balance: '1000',
      groupId: group.id
    }
  });

  const providers = [
    { name: 'Demo OpenAI Compatible Provider', baseUrl: 'https://api.openai.com', apiKey: encryptProviderSecret(process.env.OPENAI_API_KEY || 'dummy'), status: 'ACTIVE' as const, priority: 1, timeoutMs: 30000 },
    { name: 'Anthropic', baseUrl: 'https://api.anthropic.com', apiKey: encryptProviderSecret('dummy'), status: 'DISABLED' as const, priority: 100, timeoutMs: 30000 },
    { name: 'DeepSeek', baseUrl: 'https://api.deepseek.com', apiKey: encryptProviderSecret('dummy'), status: 'DISABLED' as const, priority: 100, timeoutMs: 30000 }
  ];

  for (const provider of providers) {
    await prisma.provider.upsert({ where: { name: provider.name }, update: provider, create: provider });
  }

  const models = [
    { slug: 'gpt-4o-mini', name: 'GPT-4o mini', provider: 'Demo OpenAI Compatible Provider', providerModelId: 'gpt-4o-mini', contextLength: 128000, inputPricePer1M: '1.000000', outputPricePer1M: '4.000000', capabilities: ['chat', 'json', 'tools', 'streaming'], description: 'Cost-effective OpenAI chat model for common workloads.' },
    { slug: 'claude-3-5-sonnet', name: 'Claude 3.5 Sonnet', provider: 'Anthropic', providerModelId: 'claude-3-5-sonnet-20241022', contextLength: 200000, inputPricePer1M: '21.000000', outputPricePer1M: '105.000000', capabilities: ['chat', 'json', 'tools', 'streaming'], description: 'High capability Anthropic model for reasoning and coding.' },
    { slug: 'deepseek-chat', name: 'DeepSeek Chat', provider: 'DeepSeek', providerModelId: 'deepseek-chat', contextLength: 64000, inputPricePer1M: '1.000000', outputPricePer1M: '2.000000', capabilities: ['chat', 'json', 'streaming'], description: 'DeepSeek general purpose chat model.' }
  ];

  for (const item of models) {
    const model = await prisma.aiModel.upsert({
      where: { slug: item.slug },
      update: {
        name: item.name,
        displayName: item.name,
        providerName: item.provider,
        description: item.description,
        contextLength: item.contextLength,
        inputPricePer1M: item.inputPricePer1M,
        outputPricePer1M: item.outputPricePer1M,
        capabilities: item.capabilities,
        status: 'ACTIVE'
      },
      create: {
        slug: item.slug,
        name: item.name,
        displayName: item.name,
        providerName: item.provider,
        description: item.description,
        contextLength: item.contextLength,
        inputPricePer1M: item.inputPricePer1M,
        outputPricePer1M: item.outputPricePer1M,
        capabilities: item.capabilities
      }
    });
    const provider = await prisma.provider.findUniqueOrThrow({ where: { name: item.provider } });
    await prisma.modelChannel.upsert({
      where: { modelId_providerId_upstreamModelName: { modelId: model.id, providerId: provider.id, upstreamModelName: item.providerModelId } },
      update: { upstreamModelName: item.providerModelId, providerModelId: item.providerModelId, status: 'ACTIVE', priority: item.slug === 'gpt-4o-mini' ? 1 : 100, enabled: true, weight: 100 },
      create: { modelId: model.id, providerId: provider.id, upstreamModelName: item.providerModelId, providerModelId: item.providerModelId, status: 'ACTIVE', priority: item.slug === 'gpt-4o-mini' ? 1 : 100, enabled: true, weight: 100 }
    });
  }

  await prisma.systemSetting.upsert({
    where: { key: 'manual_recharge_enabled' },
    update: { value: true, description: 'Reserved manual recharge switch for Phase 2 billing.' },
    create: { key: 'manual_recharge_enabled', value: true, description: 'Reserved manual recharge switch for Phase 2 billing.' }
  });
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
