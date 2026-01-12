/**
 * 主进程 IPC 类型定义
 * 定义主进程端的 IPC 处理器类型
 */

import type { IpcMainInvokeEvent } from 'electron';
import type {
  IpcChannel,
  AllDependenciesStatus,
  DependencyType,
  FileSelectOptions,
  FileInfo,
  ClaudeSessionConfig,
  ProcessOptions,
  ProcessResult,
  DocumentData,
} from '../../shared/types/ipc';

// ==================== 处理器参数类型 ====================

/** Ping 请求参数 */
export interface PingParams {
  message?: string;
}

/** 安装依赖请求参数 */
export interface InstallDependencyParams {
  type: DependencyType;
}

/** 选择文件请求参数 */
export interface SelectFileParams {
  options?: FileSelectOptions;
}

/** 读取文件请求参数 */
export interface ReadFileParams {
  filePath: string;
}

/** 保存文件请求参数 */
export interface SaveFileParams {
  content: string;
  fileName?: string;
}

/** 打开外部文件请求参数 */
export interface OpenFileExternalParams {
  filePath: string;
}

/** 处理文档请求参数 */
export interface ProcessDocumentParams {
  filePath: string;
  options: ProcessOptions;
}

/** 获取文档预览请求参数 */
export interface GetDocumentPreviewParams {
  filePath: string;
}

/** 启动 Claude 会话请求参数 */
export interface StartClaudeSessionParams {
  config: ClaudeSessionConfig;
}

/** 发送 Claude 消息请求参数 */
export interface SendClaudeMessageParams {
  message: string;
}

// ==================== 处理器类型映射 ====================

/** 各通道的请求参数类型映射 */
export type IpcRequestParams = {
  // 系统通道
  ping: PingParams;
  'app-version': Record<string, never>;
  'app-exit': Record<string, never>;
  // 依赖检查通道
  'check-dependencies': Record<string, never>;
  'install-dependency': InstallDependencyParams;
  // 文件操作通道
  'select-file': SelectFileParams;
  'read-file': ReadFileParams;
  'save-file': SaveFileParams;
  'open-file-external': OpenFileExternalParams;
  'workspace-path': Record<string, never>;
  // 文档处理通道
  'process-document': ProcessDocumentParams;
  'get-document-preview': GetDocumentPreviewParams;
  // Claude CLI 通道
  'claude-start-session': StartClaudeSessionParams;
  'claude-send-message': SendClaudeMessageParams;
  'claude-end-session': Record<string, never>;
};

/** 各通道的响应数据类型映射 */
export type IpcResponseData = {
  // 系统通道
  ping: string;
  'app-version': string;
  'app-exit': void;
  // 依赖检查通道
  'check-dependencies': AllDependenciesStatus;
  'install-dependency': void;
  // 文件操作通道
  'select-file': FileInfo | FileInfo[] | null;
  'read-file': Buffer;
  'save-file': string;
  'open-file-external': void;
  'workspace-path': string;
  // 文档处理通道
  'process-document': ProcessResult;
  'get-document-preview': DocumentData;
  // Claude CLI 通道
  'claude-start-session': void;
  'claude-send-message': void;
  'claude-end-session': void;
};

// ==================== 处理器函数类型 ====================

/** 泛型 IPC 处理器函数类型 */
export type IpcHandler<TChannel extends IpcChannel> = (
  event: IpcMainInvokeEvent,
  params: TChannel extends keyof IpcRequestParams ? IpcRequestParams[TChannel] : never,
) => Promise<
  TChannel extends keyof IpcResponseData
    ? { status: 'success' | 'error'; data?: IpcResponseData[TChannel]; error?: string }
    : unknown
>;

/** 处理器注册表类型 */
export type IpcHandlerRegistry = {
  [K in IpcChannel]?: IpcHandler<K>;
};
