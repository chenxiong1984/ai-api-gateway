import type { ModelPrice } from '@ai-api-gateway/shared';

export const mockModels: ModelPrice[] = [
  { id: 'nova-chat-pro', name: 'Nova Chat Pro', provider: 'Provider Alpha', inputPricePerMillion: 8, outputPricePerMillion: 24, contextLength: 128000, capabilities: ['chat', 'tools', 'json', 'streaming'], description: 'High capability chat model for complex workflows.' },
  { id: 'nova-chat-lite', name: 'Nova Chat Lite', provider: 'Provider Alpha', inputPricePerMillion: 1.2, outputPricePerMillion: 4, contextLength: 64000, capabilities: ['chat', 'json', 'streaming'], description: 'Low cost model for common chat and batch jobs.' },
  { id: 'vision-spark', name: 'Vision Spark', provider: 'Provider Beta', inputPricePerMillion: 5, outputPricePerMillion: 15, contextLength: 32000, capabilities: ['chat', 'vision', 'json'], description: 'Multimodal-ready placeholder model.' }
];
