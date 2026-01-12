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
  // 依赖检查通道
  | 'check-dependencies'
  | 'install-dependency'
  | 'dependency-install-progress'
  // 文件操作通道
  | 'select-file'
  | 'read-file'
  | 'save-file'
  | 'open-file-external'
  | 'workspace-path'
  // 文档处理通道
  | 'process-document'
  | 'get-document-preview'
  // Claude CLI 通道
  | 'claude-start-session'
  | 'claude-send-message'
  | 'claude-end-session'
  | 'claude-stream-response'
  | 'claude-stream-error';

/** 响应状态 */
export type ResponseStatus = 'success' | 'error';

/** 通用响应包装器 */
export interface IpcResponse<T = void> {
  status: ResponseStatus;
  data?: T;
  error?: string;
}

// ==================== 依赖检查类型 ====================

/** 依赖类型 */
export type DependencyType = 'nodejs' | 'claude-native' | 'claude-npm' | 'claude-path';

/** 依赖状态 */
export interface DependencyStatus {
  type: DependencyType;
  installed: boolean;
  version?: string;
  path?: string;
}

/** 所有依赖状态 */
export interface AllDependenciesStatus {
  nodejs: DependencyStatus;
  claude: DependencyStatus;
  canProceed: boolean;
}

/** 安装进度 */
export interface InstallProgress {
  stage: 'downloading' | 'installing' | 'verifying' | 'complete' | 'error';
  percent: number;
  message: string;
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

// ==================== Claude CLI 类型 ====================

/** Claude 会话配置 */
export interface ClaudeSessionConfig {
  documentContext?: string;
  workspacePath?: string;
}

/** Claude 消息 */
export interface ClaudeMessage {
  role: 'user' | 'assistant';
  content: string;
  timestamp: number;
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
  | { channel: 'dependency-install-progress'; data: InstallProgress }
  | { channel: 'claude-stream-response'; data: StreamChunk }
  | { channel: 'claude-stream-error'; data: { error: string } };

// ==================== API 类型 ====================

/** 主进程 API 接口 (在预加载脚本中实现) */
export interface ElectronAPI {
  // 系统方法
  ping: () => Promise<string>;
  getAppVersion: () => Promise<string>;
  exitApp: () => Promise<void>;

  // 依赖检查方法
  checkDependencies: () => Promise<IpcResponse<AllDependenciesStatus>>;
  installDependency: (type: DependencyType) => Promise<IpcResponse<void>>;

  // 文件操作方法
  selectFile: (options?: FileSelectOptions) => Promise<IpcResponse<FileInfo | FileInfo[] | null>>;
  readFile: (filePath: string) => Promise<IpcResponse<Buffer>>;
  saveFile: (content: string, fileName?: string) => Promise<IpcResponse<string>>;
  openFileExternal: (filePath: string) => Promise<IpcResponse<void>>;
  getWorkspacePath: () => Promise<IpcResponse<string>>;

  // 文档处理方法
  processDocument: (filePath: string, options: ProcessOptions) => Promise<IpcResponse<ProcessResult>>;
  getDocumentPreview: (filePath: string) => Promise<IpcResponse<DocumentData>>;

  // Claude CLI 方法
  startClaudeSession: (config: ClaudeSessionConfig) => Promise<IpcResponse<void>>;
  sendClaudeMessage: (message: string) => Promise<IpcResponse<void>>;
  endClaudeSession: () => Promise<IpcResponse<void>>;

  // 事件监听器
  onDependencyInstallProgress: (callback: (progress: InstallProgress) => void) => () => void;
  onClaudeStreamResponse: (callback: (chunk: StreamChunk) => void) => () => void;
  onClaudeStreamError: (callback: (error: string) => void) => () => void;
}
