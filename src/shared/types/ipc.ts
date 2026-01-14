/**
 * IPC 通信类型定义
 * 定义主进程和渲染进程之间的通信接口
 */

// ==================== 基础类型 ====================

/** IPC 通道名称类型 */
export type IpcChannel =
  | // 系统通道
  'ping'
  | 'app-version'
  | 'app-exit'
  // 文件操作通道
  | 'select-file'
  | 'read-file'
  | 'save-file'
  | 'open-file-external'
  | 'workspace-path'
  // 文档处理通道
  | 'process-document'
  | 'get-document-preview'
  | 'execute-command'
  // AI 服务通道
  | 'ai-configure'
  | 'ai-get-config'
  | 'ai-send-message'
  | 'ai-stream-response'
  | 'ai-stream-error';

/** 响应状态 */
export type ResponseStatus = 'success' | 'error';

/** 通用响应包装器 */
export interface IpcResponse<T = void> {
  status: ResponseStatus;
  data?: T;
  error?: string;
}

// ==================== 文件操作类型 ====================

/** 支持的文件类型 */
export type SupportedFileType = '.xlsx' | '.xls' | '.docx';

/** 文件信息 */
export interface FileInfo {
  name: string;
  path: string;
  type: SupportedFileType;
  size: number;
  lastModified: number;
}

/** 文件选择选项 */
export interface FileSelectOptions {
  title?: string;
  filters?: Array<{ name: string; extensions: string[] }>;
  properties?: Array<'openFile' | 'multiSelections'>;
}

// ==================== 文档处理类型 ====================

/** 文档类型 */
export type DocumentType = 'excel' | 'word';

/** 文档数据 */
export interface DocumentData {
  type: DocumentType;
  fileInfo: FileInfo;
  content?: string;
  rows?: unknown[];
  sheets?: string[];
  metadata?: {
    rowCount?: number;
    columnCount?: number;
    author?: string;
    created?: string;
    modified?: string;
  };
}

/** 处理选项 */
export interface ProcessOptions {
  operation: string;
  params?: Record<string, unknown>;
}

/** 处理结果 */
export interface ProcessResult {
  success: boolean;
  outputPath?: string;
  message?: string;
  error?: string;
}

/** 流式响应数据 */
export interface StreamChunk {
  chunk: string;
  done: boolean;
  error?: string;
}

// ==================== 事件类型 ====================

/** 渲染进程发送给主进程的事件 (Invoke) */
export type IpcInvokeEvent = {
  [K in IpcChannel]: {
    channel: K;
  }
}[IpcChannel];

/** 主进程发送给渲染进程的事件 (Send) */
export type IpcSendEvent =
  | { channel: 'ai-stream-response'; data: { content: string; done: boolean } }
  | { channel: 'ai-stream-error'; data: { error: string } }
  | { channel: 'command-result'; data: { success: boolean; data?: unknown; message?: string; error?: string } };

// ==================== API 类型 ====================

/** 主进程 API 接口 (在预加载脚本中实现) */
export interface ElectronAPI {
  // 系统方法
  ping: () => Promise<string>;
  getAppVersion: () => Promise<string>;
  exitApp: () => Promise<void>;

  // 文件操作方法 (已通过 unwrapIpcResponse 解包)
  selectFile: (options?: FileSelectOptions) => Promise<FileInfo | FileInfo[] | null>;
  readFile: (filePath: string) => Promise<Buffer>;
  saveFile: (content: string, fileName?: string) => Promise<string>;
  openFileExternal: (filePath: string) => Promise<void>;
  getWorkspacePath: () => Promise<string>;

  // 文档处理方法 (已通过 unwrapIpcResponse 解包)
  processDocument: (filePath: string, options: ProcessOptions) => Promise<ProcessResult>;
  getDocumentPreview: (filePath: string) => Promise<DocumentData>;

  // AI 服务方法 (已通过 unwrapIpcResponse 解包)
  configureAI: (config: { provider: string; apiKey: string; baseURL?: string; model?: string }) => Promise<void>;
  getAIConfig: () => Promise<{ provider: string; model?: string } | null>;
  sendAIMessage: (messages: Array<{ role: string; content: string }>, documentContext?: string) => Promise<void>;

  // 命令执行方法 (已通过 unwrapIpcResponse 解包)
  executeCommand: (filePath: string, command: { action: string; params?: Record<string, unknown> }) => Promise<{
    success: boolean;
    data?: unknown;
    message?: string;
    error?: string;
  }>;

  // 事件监听器
  onAIStreamResponse: (callback: (chunk: { content: string; done: boolean }) => void) => () => void;
  onAIStreamError: (callback: (error: string) => void) => () => void;
  onCommandResult: (callback: (result: { success: boolean; data?: unknown; message?: string; error?: string }) => void) => () => void;
}
