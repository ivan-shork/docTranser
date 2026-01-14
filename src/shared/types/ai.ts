/**
 * AI 服务相关类型定义
 */

// ==================== API 提供商 ====================

/** 支持的 API 提供商 */
export type AIProvider = 'openai' | 'anthropic' | 'custom';

/** OpenAI 模型 */
export type OpenAIModel = 'gpt-4' | 'gpt-4-turbo' | 'gpt-3.5-turbo' | 'gpt-4o';

/** Anthropic 模型 */
export type AnthropicModel = 'claude-3-opus' | 'claude-3-sonnet' | 'claude-3-haiku';

/** 自定义模型 */
export type CustomModel = string;

/** 所有模型类型 */
export type AIModel = OpenAIModel | AnthropicModel | CustomModel;

// ==================== 配置 ====================

/** AI 服务配置 */
export interface AIServiceConfig {
  provider: AIProvider;
  apiKey: string;
  baseURL?: string;
  model?: AIModel;
  temperature?: number;
  maxTokens?: number;
}

// ==================== 聊天消息 ====================

/** 聊天消息角色 */
export type ChatRole = 'system' | 'user' | 'assistant';

/** 聊天消息 */
export interface ChatMessage {
  role: ChatRole;
  content: string;
}

// ==================== 响应 ====================

/** 流式响应块 */
export interface StreamChunk {
  content: string;
  done: boolean;
  error?: string;
}

/** 聊天响应 */
export interface ChatResponse {
  content: string;
  finishReason?: 'stop' | 'length' | 'content_filter';
  usage?: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };
}

// ==================== 意图识别 ====================

/** 文档处理意图 */
export type DocumentIntent =
  | 'convert-excel-csv'
  | 'convert-excel-json'
  | 'convert-word-text'
  | 'convert-word-html'
  | 'extract-tables'
  | 'extract-images'
  | 'analyze-data'
  | 'summarize-document'
  | 'translate-document'
  | 'custom-query';

/** 意图识别结果 */
export interface IntentRecognition {
  intent: DocumentIntent;
  confidence: number;
  parameters?: Record<string, unknown>;
}

// ==================== 文档操作 ====================

/** 文档操作结果 */
export interface DocumentOperationResult {
  success: boolean;
  operation: string;
  outputPath?: string;
  message?: string;
  error?: string;
  data?: unknown;
}
