/**
 * ChatWindow 组件
 * AI 聊天界面，支持流式响应显示
 */

import { useState, useEffect, useRef, useCallback } from 'react';

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
  timestamp: number;
  isStreaming?: boolean;
}

interface ChatWindowProps {
  documentContext?: string;
  workspacePath?: string;
  onSendMessage?: (message: string) => void;
}

export function ChatWindow({
  documentContext = '',
  workspacePath = '',
  onSendMessage,
}: ChatWindowProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [isConfigured, setIsConfigured] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  // 自动滚动到底部
  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages, scrollToBottom]);

  // 检查 AI 是否已配置
  useEffect(() => {
    async function checkConfig() {
      try {
        const config = await window.electronAPI.getAIConfig();
        setIsConfigured(config !== null);
        if (!config) {
          setError('AI 服务未配置，请先在设置中配置 API Key');
        }
      } catch (err) {
        console.error('[ChatWindow] Failed to check AI config:', err);
      }
    }
    checkConfig();
  }, []);

  // 监听流式响应
  useEffect(() => {
    const unsubscribe = window.electronAPI.onAIStreamResponse((chunk: { content: string; done: boolean }) => {
      console.log('[ChatWindow] Stream chunk received:', JSON.stringify(chunk));

      setMessages((prev) => {
        const newMessages = [...prev];

        // 查找当前正在流式传输的消息
        const lastMessage = newMessages[newMessages.length - 1];

        if (chunk.done) {
          // 流式传输完成
          if (lastMessage && lastMessage.isStreaming) {
            newMessages[newMessages.length - 1] = { ...lastMessage, isStreaming: false };
          }
          setIsProcessing(false);
        } else if (chunk.content) {
          // 确保 chunk 是字符串
          const content = String(chunk.content);

          // 追加流式数据
          if (lastMessage && lastMessage.isStreaming) {
            newMessages[newMessages.length - 1] = {
              ...lastMessage,
              content: lastMessage.content + content,
            };
          } else {
            // 创建新的助手消息
            newMessages.push({
              role: 'assistant',
              content,
              timestamp: Date.now(),
              isStreaming: true,
            });
          }
        }

        return newMessages;
      });
    });

    return unsubscribe;
  }, []);

  // 监听流式错误
  useEffect(() => {
    const unsubscribe = window.electronAPI.onAIStreamError((errorMsg: string) => {
      setError(errorMsg);
      setIsProcessing(false);
    });

    return unsubscribe;
  }, []);

  // 发送消息
  const handleSend = useCallback(async () => {
    const message = inputValue.trim();
    if (!message || isProcessing || !isConfigured) {
      return;
    }

    setInputValue('');
    setError(null);
    setIsProcessing(true);

    // 构建消息历史
    const chatMessages = [
      ...messages.map((m) => ({
        role: m.role as 'user' | 'assistant',
        content: m.content,
      })),
      { role: 'user' as const, content: message },
    ];

    // 添加用户消息到显示列表
    setMessages((prev) => [
      ...prev,
      {
        role: 'user',
        content: message,
        timestamp: Date.now(),
      },
    ]);

    try {
      // 通过 IPC 发送消息
      await window.electronAPI.sendAIMessage(chatMessages, documentContext);
      onSendMessage?.(message);
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : '发送消息失败';
      setError(errMsg);
      setIsProcessing(false);
    }
  }, [inputValue, isProcessing, isConfigured, messages, documentContext, onSendMessage]);

  // 处理键盘事件
  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        handleSend();
      }
    },
    [handleSend]
  );

  // 清除错误
  const clearError = useCallback(() => {
    setError(null);
  }, []);

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        backgroundColor: '#ffffff',
        borderRadius: '8px',
        overflow: 'hidden',
      }}
    >
      {/* 连接状态栏 */}
      <div
        style={{
          padding: '12px 16px',
          borderBottom: '1px solid #e5e7eb',
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          backgroundColor: '#f9fafb',
        }}
      >
        <div
          style={{
            width: '8px',
            height: '8px',
            borderRadius: '50%',
            backgroundColor: isConfigured ? '#10b981' : '#ef4444',
            animation: isConfigured ? 'pulse 2s infinite' : 'none',
          }}
        />
        <span
          style={{
            fontSize: '14px',
            fontWeight: '500',
            color: '#374151',
          }}
        >
          {isConfigured ? 'AI 已连接' : '未配置'}
        </span>
        {documentContext && (
          <span
            style={{
              fontSize: '12px',
              color: '#6b7280',
              marginLeft: 'auto',
            }}
          >
            已加载文档上下文
          </span>
        )}
      </div>

      {/* 错误提示 */}
      {error && (
        <div
          style={{
            padding: '12px 16px',
            backgroundColor: '#fef2f2',
            borderBottom: '1px solid #fecaca',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <span style={{ fontSize: '14px', color: '#991b1b' }}>{error}</span>
          <button
            onClick={clearError}
            style={{
              background: 'none',
              border: 'none',
              color: '#991b1b',
              cursor: 'pointer',
              fontSize: '18px',
              lineHeight: 1,
            }}
          >
            ×
          </button>
        </div>
      )}

      {/* 消息列表 */}
      <div
        style={{
          flex: 1,
          overflowY: 'auto',
          padding: '16px',
          display: 'flex',
          flexDirection: 'column',
          gap: '16px',
        }}
      >
        {messages.length === 0 ? (
          <div
            style={{
              flex: 1,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#9ca3af',
              textAlign: 'center',
            }}
          >
            <svg
              width="48"
              height="48"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              style={{ marginBottom: '12px' }}
            >
              <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
            </svg>
            <p style={{ margin: 0, fontSize: '14px' }}>
              {isConfigured ? '开始与 AI 对话' : '请先在设置中配置 AI 服务'}
            </p>
            {documentContext && isConfigured && (
              <p style={{ margin: '8px 0 0 0', fontSize: '12px' }}>
                文档上下文已加载，你可以直接提问
              </p>
            )}
          </div>
        ) : (
          messages.map((msg, index) => (
            <div
              key={index}
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: msg.role === 'user' ? 'flex-end' : 'flex-start',
              }}
            >
              <div
                style={{
                  maxWidth: '70%',
                  padding: '12px 16px',
                  borderRadius: '12px',
                  backgroundColor: msg.role === 'user' ? '#3b82f6' : '#f3f4f6',
                  color: msg.role === 'user' ? '#ffffff' : '#1f2937',
                  fontSize: '14px',
                  lineHeight: '1.5',
                  wordBreak: 'break-word',
                  ...(msg.role === 'user'
                    ? { borderBottomRightRadius: '4px' }
                    : { borderBottomLeftRadius: '4px' }),
                }}
              >
                {msg.content}
                {msg.isStreaming && (
                  <span
                    style={{
                      display: 'inline-block',
                      marginLeft: '4px',
                      animation: 'blink 1s infinite',
                    }}
                  >
                    ▊
                  </span>
                )}
              </div>
              <span
                style={{
                  fontSize: '11px',
                  color: '#9ca3af',
                  marginTop: '4px',
                  marginLeft: '4px',
                  marginRight: '4px',
                }}
              >
                {new Date(msg.timestamp).toLocaleTimeString()}
              </span>
            </div>
          ))
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* 输入框 */}
      <div
        style={{
          padding: '16px',
          borderTop: '1px solid #e5e7eb',
          backgroundColor: '#f9fafb',
        }}
      >
        <div
          style={{
            display: 'flex',
            gap: '8px',
            alignItems: 'flex-end',
          }}
        >
          <textarea
            ref={inputRef}
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="输入消息... (Enter 发送，Shift+Enter 换行)"
            disabled={!isConfigured || isProcessing}
            style={{
              flex: 1,
              minHeight: '44px',
              maxHeight: '120px',
              padding: '10px 14px',
              border: '1px solid #d1d5db',
              borderRadius: '8px',
              fontSize: '14px',
              fontFamily: 'inherit',
              resize: 'vertical',
              outline: 'none',
              ...(inputValue.length > 0
                ? { borderColor: '#3b82f6' }
                : { borderColor: '#d1d5db' }),
            }}
          />
          <button
            onClick={handleSend}
            disabled={!inputValue.trim() || !isConfigured || isProcessing}
            style={{
              padding: '10px 20px',
              backgroundColor: !inputValue.trim() || !isConfigured || isProcessing
                ? '#9ca3af'
                : '#3b82f6',
              color: '#ffffff',
              border: 'none',
              borderRadius: '8px',
              fontSize: '14px',
              fontWeight: '500',
              cursor: !inputValue.trim() || !isConfigured || isProcessing
                ? 'not-allowed'
                : 'pointer',
              transition: 'background-color 0.2s',
              minHeight: '44px',
            }}
          >
            {isProcessing ? (
              <span
                style={{
                  display: 'inline-block',
                  animation: 'spin 1s linear infinite',
                }}
              >
                ⏳
              </span>
            ) : (
              '发送'
            )}
          </button>
        </div>
        <div
          style={{
            fontSize: '11px',
            color: '#9ca3af',
            marginTop: '8px',
            textAlign: 'center',
          }}
        >
          由 AI API 驱动
        </div>
      </div>

      {/* 样式 */}
      <style>{`
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.5; }
        }
        @keyframes blink {
          0%, 50% { opacity: 1; }
          51%, 100% { opacity: 0; }
        }
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}
