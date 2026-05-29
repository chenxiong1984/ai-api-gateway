export type ModelCapability = 'chat' | 'vision' | 'tools' | 'json' | 'streaming' | 'embedding';

export interface ModelPrice {
  id: string;
  name: string;
  provider: string;
  inputPricePerMillion: number;
  outputPricePerMillion: number;
  contextLength: number;
  capabilities: ModelCapability[];
  description: string;
}

export interface RequestLogItem {
  id: string;
  createdAt: string;
  model: string;
  status: 'success' | 'failed';
  inputTokens: number;
  outputTokens: number;
  cost: number;
  latencyMs: number;
}

export interface OpenAIChatMessage {
  role: 'system' | 'user' | 'assistant' | 'tool';
  content: string;
  [key: string]: unknown;
}

export interface OpenAIChatCompletionRequest {
  model: string;
  messages: OpenAIChatMessage[];
  temperature?: number;
  stream?: boolean;
  max_tokens?: number;
  [key: string]: unknown;
}
