/**
 * 预加载脚本
 * 在渲染进程中暴露类型安全的 API
 */

import { contextBridge, ipcRenderer } from 'electron';
import type { ElectronAPI, IpcResponse } from '../../shared/types/ipc';

// ==================== 辅助函数 ====================

/**
 * 从 IpcResponse 中解包数据，如果出错则抛出异常
 */
async function unwrapIpcResponse<T>(promise: Promise<IpcResponse<T>>): Promise<T> {
  const response = await promise;
  if (response.status === 'error') {
    throw new Error(response.error || 'Unknown error');
  }
  return response.data as T;
}

// ==================== 事件监听器管理 ====================

/**
 * 创建事件监听器包装器
 * 提供自动清理功能
 */
function createEventListener<T>(channel: string) {
  const listeners = new Set<(data: T) => void>();

  return {
    subscribe: (callback: (data: T) => void): (() => void) => {
      const wrappedCallback = (_event: Electron.IpcRendererEvent, data: unknown) => {
        callback(data as T);
      };

      listeners.add(callback);
      ipcRenderer.on(channel, wrappedCallback);

      // 返回取消订阅函数
      return () => {
        listeners.delete(callback);
        ipcRenderer.removeListener(channel, wrappedCallback);
      };
    },
  };
}

// ==================== 暴露的 API ====================

const electronAPI: ElectronAPI = {
  // ==================== 系统方法 ====================
  ping: () => unwrapIpcResponse(ipcRenderer.invoke('ping')),
  getAppVersion: () => unwrapIpcResponse(ipcRenderer.invoke('app-version')),
  exitApp: () => unwrapIpcResponse(ipcRenderer.invoke('app-exit')),

  // ==================== 文件操作方法 ====================
  selectFile: (options) => unwrapIpcResponse(ipcRenderer.invoke('select-file', { options })),
  readFile: (filePath) => unwrapIpcResponse(ipcRenderer.invoke('read-file', { filePath })),
  saveFile: (content, fileName) => unwrapIpcResponse(ipcRenderer.invoke('save-file', { content, fileName })),
  openFileExternal: (filePath) => unwrapIpcResponse(ipcRenderer.invoke('open-file-external', { filePath })),
  getWorkspacePath: () => unwrapIpcResponse(ipcRenderer.invoke('workspace-path')),

  // ==================== 文档处理方法 ====================
  processDocument: (filePath, options) =>
    unwrapIpcResponse(ipcRenderer.invoke('process-document', { filePath, options })),
  getDocumentPreview: (filePath) => unwrapIpcResponse(ipcRenderer.invoke('get-document-preview', { filePath })),
  executeCommand: (filePath, command) =>
    unwrapIpcResponse(ipcRenderer.invoke('execute-command', { filePath, command })),

  // ==================== AI 服务方法 ====================
  configureAI: (config) => unwrapIpcResponse(ipcRenderer.invoke('ai-configure', { config })),
  getAIConfig: () => unwrapIpcResponse(ipcRenderer.invoke('ai-get-config')),
  sendAIMessage: (messages, documentContext) =>
    unwrapIpcResponse(ipcRenderer.invoke('ai-send-message', { messages, documentContext })),

  // ==================== 事件监听器 ====================
  onAIStreamResponse: (callback) => {
    const { subscribe } = createEventListener('ai-stream-response');
    return subscribe(callback as (data: unknown) => void);
  },

  onAIStreamError: (callback) => {
    const { subscribe } = createEventListener('ai-stream-error');
    // 错误数据格式是 { error: string }，需要提取 error 字段
    return subscribe((data: unknown) => {
      const errorData = data as { error: string };
      callback(errorData.error);
    });
  },

  onCommandResult: (callback) => {
    const { subscribe } = createEventListener('command-result');
    return subscribe(callback as (data: unknown) => void);
  },
};

// ==================== 暴露到渲染进程 ====================

contextBridge.exposeInMainWorld('electronAPI', electronAPI);

// 导出类型，供 TypeScript 使用
export type { ElectronAPI };
