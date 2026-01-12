/**
 * 渲染进程全局类型声明
 * 扩展 window 对象以包含 electronAPI
 */

import type { ElectronAPI } from '../../shared/types/ipc';

declare global {
  interface Window {
    electronAPI: ElectronAPI;
  }
}

export {};
