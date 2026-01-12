/**
 * IPC 处理器实现
 * 实现所有 IPC 通道的处理逻辑
 */

import { ipcMain, dialog, shell, app } from 'electron';
import type { IpcMainInvokeEvent } from 'electron';
import { readFile as fsReadFile, writeFile, mkdir } from 'fs/promises';
import { existsSync } from 'fs';
import { join } from 'path';
import type {
  IpcHandler,
  IpcHandlerRegistry,
  IpcRequestParams,
} from './types';
import type { IpcResponse } from '../../shared/types/ipc';
import type { IpcResponseData } from './types';
import { APP_VERSION, WORKSPACE_DIR, WORKSPACE_DIRS } from '../../shared/constants';
import { DependencyChecker } from '../services/DependencyChecker';
import { DocumentProcessor } from '../services/DocumentProcessor';

// ==================== 辅助函数 ====================

/**
 * 创建成功响应
 */
function createSuccessResponse<T>(data: T): IpcResponse<T> {
  return {
    status: 'success',
    data,
  };
}

/**
 * 创建错误响应
 */
function createErrorResponse(error: string): IpcResponse {
  return {
    status: 'error',
    error,
  };
}

/**
 * 异步处理器包装器 - 捕获异常并转换为 IpcResponse
 */
function wrapHandler<TChannel extends keyof IpcResponseData>(
  handler: (event: IpcMainInvokeEvent, params: IpcRequestParams[TChannel]) => Promise<IpcResponseData[TChannel]>
): IpcHandler<TChannel> {
  return async (event, params) => {
    try {
      const result = await handler(event as IpcMainInvokeEvent, params as any);
      return createSuccessResponse(result);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      return createErrorResponse(message) as any;
    }
  };
}

/**
 * 获取工作空间路径
 */
function getWorkspacePath(): string {
  const userDataPath = app.getPath('userData');
  return join(userDataPath, WORKSPACE_DIR);
}

/**
 * 确保工作空间目录存在
 */
async function ensureWorkspaceDirs(): Promise<void> {
  const basePath = getWorkspacePath();
  for (const dir of Object.values(WORKSPACE_DIRS)) {
    const dirPath = join(basePath, dir);
    if (!existsSync(dirPath)) {
      await mkdir(dirPath, { recursive: true });
    }
  }
}

// ==================== 系统通道处理器 ====================

/**
 * Ping 处理器 - 用于测试连接
 */
const pingHandler: IpcHandler<'ping'> = wrapHandler(async (_event, params) => {
  return params.message ? `Echo: ${params.message}` : 'pong';
});

/**
 * 获取应用版本
 */
const appVersionHandler: IpcHandler<'app-version'> = wrapHandler(async () => {
  return APP_VERSION;
});

/**
 * 退出应用
 */
const appExitHandler: IpcHandler<'app-exit'> = wrapHandler(async () => {
  app.quit();
  return undefined as void;
});

// ==================== 依赖检查通道处理器 ====================

/**
 * 检查依赖状态
 */
const checkDependenciesHandler: IpcHandler<'check-dependencies'> = wrapHandler(async () => {
  return await DependencyChecker.checkAllDependencies();
});

/**
 * 安装依赖
 */
const installDependencyHandler: IpcHandler<'install-dependency'> = wrapHandler(async (_event, params) => {
  await DependencyChecker.installDependency(params.type);
  return undefined as void;
});

// ==================== 文件操作通道处理器 ====================

/**
 * 打开文件选择对话框
 */
const selectFileHandler: IpcHandler<'select-file'> = wrapHandler(async (_event, params) => {
  const result = await dialog.showOpenDialog({
    title: params.options?.title || '选择文件',
    filters: params.options?.filters || [
      {
        name: '支持的文档',
        extensions: ['xlsx', 'xls', 'docx'],
      },
      {
        name: 'Excel 文件',
        extensions: ['xlsx', 'xls'],
      },
      {
        name: 'Word 文件',
        extensions: ['docx'],
      },
      {
        name: '所有文件',
        extensions: ['*'],
      },
    ],
    properties: params.options?.properties || ['openFile'],
  });

  if (result.canceled || result.filePaths.length === 0) {
    return null;
  }

  const files = result.filePaths.map((filePath) => {
    const path = require('path');
    return {
      name: path.basename(filePath),
      path: filePath,
      type: path.extname(filePath) as any,
      size: 0, // 需要通过 fs.stat 获取
      lastModified: Date.now(),
    };
  });

  return params.options?.properties?.includes('multiSelections') ? files : files[0];
});

/**
 * 读取文件
 */
const readFileHandler: IpcHandler<'read-file'> = wrapHandler(async (_event, params) => {
  return await fsReadFile(params.filePath);
});

/**
 * 保存文件
 */
const saveFileHandler: IpcHandler<'save-file'> = wrapHandler(async (_event, params) => {
  await ensureWorkspaceDirs();
  const fileName = params.fileName || `document_${Date.now()}.txt`;
  const outputPath = join(getWorkspacePath(), WORKSPACE_DIRS.PROCESSED, fileName);
  await writeFile(outputPath, params.content, 'utf-8');
  return outputPath;
});

/**
 * 在外部应用中打开文件
 */
const openFileExternalHandler: IpcHandler<'open-file-external'> = wrapHandler(async (_event, params) => {
  await shell.openPath(params.filePath);
  return undefined as void;
});

/**
 * 获取工作空间路径
 */
const workspacePathHandler: IpcHandler<'workspace-path'> = wrapHandler(async () => {
  await ensureWorkspaceDirs();
  return getWorkspacePath();
});

// ==================== 文档处理通道处理器 ====================

/**
 * 处理文档
 */
const processDocumentHandler: IpcHandler<'process-document'> = wrapHandler(async (_event, params) => {
  const { operation, params: extraParams } = params.options;
  const result = await DocumentProcessor.processDocument(
    params.filePath,
    operation,
    extraParams
  );

  if (!result.success) {
    throw new Error(result.error || '文档处理失败');
  }

  return {
    success: true,
    outputPath: result.outputPath,
    message: result.message,
  };
});

/**
 * 获取文档预览
 */
const getDocumentPreviewHandler: IpcHandler<'get-document-preview'> = wrapHandler(async (_event, params) => {
  return await DocumentProcessor.getDocumentPreview(params.filePath);
});

// ==================== Claude CLI 通道处理器 ====================

/**
 * 启动 Claude 会话
 * 注意: 这里是占位实现，实际实现将在 ClaudeService 服务中完成
 */
const startClaudeSessionHandler: IpcHandler<'claude-start-session'> = wrapHandler(async () => {
  throw new Error('Claude 会话功能尚未实现 - 将在 ClaudeService 服务中实现');
});

/**
 * 发送 Claude 消息
 * 注意: 这里是占位实现，实际实现将在 ClaudeService 服务中完成
 */
const sendClaudeMessageHandler: IpcHandler<'claude-send-message'> = wrapHandler(async () => {
  throw new Error('Claude 消息发送功能尚未实现 - 将在 ClaudeService 服务中实现');
});

/**
 * 结束 Claude 会话
 * 注意: 这里是占位实现，实际实现将在 ClaudeService 服务中完成
 */
const endClaudeSessionHandler: IpcHandler<'claude-end-session'> = wrapHandler(async () => {
  throw new Error('Claude 会话结束功能尚未实现 - 将在 ClaudeService 服务中实现');
});

// ==================== 处理器注册表 ====================

/**
 * 所有 IPC 处理器
 */
export const IPC_HANDLERS: IpcHandlerRegistry = {
  // 系统通道
  ping: pingHandler,
  'app-version': appVersionHandler,
  'app-exit': appExitHandler,
  // 依赖检查通道
  'check-dependencies': checkDependenciesHandler,
  'install-dependency': installDependencyHandler,
  // 文件操作通道
  'select-file': selectFileHandler,
  'read-file': readFileHandler,
  'save-file': saveFileHandler,
  'open-file-external': openFileExternalHandler,
  'workspace-path': workspacePathHandler,
  // 文档处理通道
  'process-document': processDocumentHandler,
  'get-document-preview': getDocumentPreviewHandler,
  // Claude CLI 通道
  'claude-start-session': startClaudeSessionHandler,
  'claude-send-message': sendClaudeMessageHandler,
  'claude-end-session': endClaudeSessionHandler,
};

/**
 * 注册所有 IPC 处理器
 */
export function registerIpcHandlers(): void {
  for (const [channel, handler] of Object.entries(IPC_HANDLERS)) {
    if (handler) {
      ipcMain.handle(channel, handler as any);
    }
  }
}

/**
 * 移除所有 IPC 处理器
 */
export function unregisterIpcHandlers(): void {
  for (const channel of Object.keys(IPC_HANDLERS)) {
    ipcMain.removeHandler(channel);
  }
}
