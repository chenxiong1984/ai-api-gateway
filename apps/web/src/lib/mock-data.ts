import type { ModelPrice, RequestLogItem } from '@ai-api-gateway/shared';

export const models: ModelPrice[] = [
  { id: 'nova-chat-pro', name: 'Nova Chat Pro', provider: 'Provider Alpha', inputPricePerMillion: 8, outputPricePerMillion: 24, contextLength: 128000, capabilities: ['chat', 'tools', 'json', 'streaming'], description: '适合复杂推理、工具调用和企业级聊天场景。' },
  { id: 'nova-chat-lite', name: 'Nova Chat Lite', provider: 'Provider Alpha', inputPricePerMillion: 1.2, outputPricePerMillion: 4, contextLength: 64000, capabilities: ['chat', 'json', 'streaming'], description: '低成本、高吞吐的日常问答和批处理模型。' },
  { id: 'vision-spark', name: 'Vision Spark', provider: 'Provider Beta', inputPricePerMillion: 5, outputPricePerMillion: 15, contextLength: 32000, capabilities: ['chat', 'vision', 'json'], description: '支持图文理解的多模态模型。' },
  { id: 'code-orbit', name: 'Code Orbit', provider: 'Provider Gamma', inputPricePerMillion: 4, outputPricePerMillion: 12, contextLength: 96000, capabilities: ['chat', 'tools', 'streaming'], description: '面向代码生成、重构和研发助手场景优化。' }
];

export const logs: RequestLogItem[] = [
  { id: 'req_001', createdAt: '2026-05-29 09:30:12', model: 'Nova Chat Pro', status: 'success', inputTokens: 1280, outputTokens: 642, cost: 0.0256, latencyMs: 842 },
  { id: 'req_002', createdAt: '2026-05-29 10:12:48', model: 'Nova Chat Lite', status: 'success', inputTokens: 520, outputTokens: 208, cost: 0.0015, latencyMs: 390 },
  { id: 'req_003', createdAt: '2026-05-29 10:48:07', model: 'Vision Spark', status: 'failed', inputTokens: 900, outputTokens: 0, cost: 0, latencyMs: 1200 }
];

export const apiKeys = [
  { id: 'key_1', name: 'Production Gateway', prefix: 'ak_live_8xM2', status: '启用', createdAt: '2026-05-20', lastUsedAt: '2026-05-29 10:12' },
  { id: 'key_2', name: 'Staging', prefix: 'ak_test_3kP9', status: '禁用', createdAt: '2026-05-18', lastUsedAt: '2026-05-24 18:01' }
];
