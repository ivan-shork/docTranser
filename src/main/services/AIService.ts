/**
 * AIService 服务
 * 负责与大模型 API 的通信
 */

import { BrowserWindow } from 'electron';
import type { AIServiceConfig, ChatMessage, StreamChunk } from '../../shared/types/ai';

// ==================== 主窗口获取 ====================

/**
 * 获取主窗口
 */
function getMainWindow(): BrowserWindow | null {
  const windows = BrowserWindow.getAllWindows();
  return windows.length > 0 ? windows[0] : null;
}

/**
 * 发送流式响应数据到渲染器
 */
function sendStreamChunk(chunk: StreamChunk): void {
  const mainWindow = getMainWindow();
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('ai-stream-response', chunk);
  }
}

/**
 * 发送流式错误到渲染器
 */
function sendStreamError(error: string): void {
  const mainWindow = getMainWindow();
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('ai-stream-error', { error });
  }
}

// ==================== API 客户端 ====================

/**
 * OpenAI API 客户端
 */
class OpenAIClient {
  private config: AIServiceConfig;

  constructor(config: AIServiceConfig) {
    this.config = config;
  }

  /**
   * 发送聊天请求（流式）
   */
  async *chatStream(messages: ChatMessage[]): AsyncGenerator<string> {
    const baseUrl = this.config.baseURL || 'https://api.openai.com/v1';
    const model = this.config.model || 'gpt-3.5-turbo';

    const response = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${this.config.apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages: messages.map(m => ({
          role: m.role,
          content: m.content,
        })),
        stream: true,
        temperature: this.config.temperature || 0.7,
        max_tokens: this.config.maxTokens || 2000,
      }),
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`OpenAI API error: ${error}`);
    }

    // 处理流式响应
    const reader = response.body?.getReader();
    if (!reader) {
      throw new Error('No response body');
    }

    const decoder = new TextDecoder();
    let buffer = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() || '';

      for (const line of lines) {
        if (line.startsWith('data: ')) {
          const data = line.slice(6);
          if (data === '[DONE]') {
            return;
          }

          try {
            const parsed = JSON.parse(data);
            const content = parsed.choices?.[0]?.delta?.content;
            if (content) {
              yield content;
            }

            if (parsed.choices?.[0]?.finish_reason) {
              return;
            }
          } catch (e) {
            console.error('Failed to parse SSE data:', data);
          }
        }
      }
    }
  }
}

/**
 * Anthropic API 客户端
 */
class AnthropicClient {
  private config: AIServiceConfig;

  constructor(config: AIServiceConfig) {
    this.config = config;
  }

  /**
   * 发送聊天请求（流式）
   */
  async *chatStream(messages: ChatMessage[]): AsyncGenerator<string> {
    const baseUrl = this.config.baseURL || 'https://api.anthropic.com/v1';
    const model = this.config.model || 'claude-3-haiku';

    const response = await fetch(`${baseUrl}/messages`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': this.config.apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model,
        messages: messages
          .filter(m => m.role !== 'system')
          .map(m => ({
            role: m.role,
            content: m.content,
          })),
        system: messages.find(m => m.role === 'system')?.content,
        stream: true,
        max_tokens: this.config.maxTokens || 2000,
      }),
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`Anthropic API error: ${error}`);
    }

    // 处理流式响应
    const reader = response.body?.getReader();
    if (!reader) {
      throw new Error('No response body');
    }

    const decoder = new TextDecoder();
    let buffer = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() || '';

      for (const line of lines) {
        if (line.startsWith('data: ')) {
          const data = line.slice(6);
          if (data === '[DONE]') {
            return;
          }

          try {
            const parsed = JSON.parse(data);
            if (parsed.type === 'content_block_delta') {
              const content = parsed.delta?.text;
              if (content) {
                yield content;
              }
            } else if (parsed.type === 'message_stop') {
              return;
            }
          } catch (e) {
            console.error('Failed to parse SSE data:', data);
          }
        }
      }
    }
  }
}

// ==================== AI 服务 ====================

/** 当前配置 */
let currentConfig: AIServiceConfig | null = null;

/** 当前客户端 */
let currentClient: OpenAIClient | AnthropicClient | null = null;

/**
 * 配置 AI 服务
 */
export function configureAI(config: AIServiceConfig): void {
  currentConfig = config;

  // 根据提供商创建客户端
  switch (config.provider) {
    case 'openai':
      currentClient = new OpenAIClient(config);
      break;
    case 'anthropic':
      currentClient = new AnthropicClient(config);
      break;
    case 'custom':
      currentClient = new OpenAIClient({ ...config, baseURL: config.baseURL || 'https://api.openai.com/v1' });
      break;
  }

  console.log('[AIService] 已配置', config.provider, '模型:', config.model);
}

/**
 * 获取当前配置
 */
export function getConfig(): AIServiceConfig | null {
  return currentConfig;
}

/**
 * 发送聊天消息（流式）
 */
export async function sendChatMessage(
  messages: ChatMessage[],
  documentContext?: string
): Promise<void> {
  if (!currentClient) {
    throw new Error('AI 服务未配置，请先设置 API Key');
  }

  console.log('[AIService] 发送消息，文档上下文长度:', documentContext?.length || 0);

  try {
    // 构建完整的消息列表
    const fullMessages: ChatMessage[] = [...messages];

    // 添加系统提示词
    if (documentContext) {
      fullMessages.unshift({
        role: 'system',
        content: `你是一个文档处理助手。用户上传了文档，以下是其内容：\n\n${documentContext}\n\n请根据用户的需求处理文档或回答问题。`,
      });
    }

    // 流式发送响应
    for await (const chunk of currentClient.chatStream(fullMessages)) {
      sendStreamChunk({ content: chunk, done: false });
    }

    // 发送完成信号
    sendStreamChunk({ content: '', done: true });

    console.log('[AIService] 消息处理完成');
  } catch (error) {
    console.error('[AIService] 发送消息失败:', error);
    const errorMessage = error instanceof Error ? error.message : '发送消息失败';
    sendStreamError(errorMessage);
    throw error;
  }
}

/**
 * 取消当前请求（如果支持）
 */
export function cancelRequest(): void {
  // TODO: 实现请求取消逻辑
  console.log('[AIService] 取消请求');
}
