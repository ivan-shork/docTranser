/**
 * IPC 通道定义
 * 定义所有可用的 IPC 通道及其配置
 */

import type { IpcChannel } from '../../shared/types/ipc';

// ==================== 通道配置 ====================

/** 通道配置接口 */
export interface ChannelConfig {
  /** 通道名称 */
  channel: IpcChannel;
  /** 是否需要双向通信 (invoke/handle) */
  bidirectional: boolean;
  /** 描述 */
  description: string;
}

// ==================== 通道定义 ====================

/** 所有 IPC 通道配置 */
export const IPC_CHANNELS: ChannelConfig[] = [
  // 系统通道
  {
    channel: 'ping',
    bidirectional: true,
    description: '测试连接是否正常',
  },
  {
    channel: 'app-version',
    bidirectional: true,
    description: '获取应用版本号',
  },
  {
    channel: 'app-exit',
    bidirectional: true,
    description: '退出应用',
  },
  // 依赖检查通道
  {
    channel: 'check-dependencies',
    bidirectional: true,
    description: '检查依赖安装状态',
  },
  {
    channel: 'install-dependency',
    bidirectional: true,
    description: '安装缺失的依赖',
  },
  {
    channel: 'dependency-install-progress',
    bidirectional: false,
    description: '依赖安装进度推送',
  },
  // 文件操作通道
  {
    channel: 'select-file',
    bidirectional: true,
    description: '打开文件选择对话框',
  },
  {
    channel: 'read-file',
    bidirectional: true,
    description: '读取文件内容',
  },
  {
    channel: 'save-file',
    bidirectional: true,
    description: '保存文件',
  },
  {
    channel: 'open-file-external',
    bidirectional: true,
    description: '在默认应用中打开文件',
  },
  {
    channel: 'workspace-path',
    bidirectional: true,
    description: '获取工作空间路径',
  },
  // 文档处理通道
  {
    channel: 'process-document',
    bidirectional: true,
    description: '处理文档 (Excel/Word)',
  },
  {
    channel: 'get-document-preview',
    bidirectional: true,
    description: '获取文档预览',
  },
  // Claude CLI 通道
  {
    channel: 'claude-start-session',
    bidirectional: true,
    description: '启动 Claude CLI 会话',
  },
  {
    channel: 'claude-send-message',
    bidirectional: true,
    description: '向 Claude 发送消息',
  },
  {
    channel: 'claude-end-session',
    bidirectional: true,
    description: '结束 Claude 会话',
  },
  {
    channel: 'claude-stream-response',
    bidirectional: false,
    description: 'Claude 流式响应推送',
  },
  {
    channel: 'claude-stream-error',
    bidirectional: false,
    description: 'Claude 错误推送',
  },
];

// ==================== 通道工具函数 ====================

/** 获取所有双向通道 */
export function getBidirectionalChannels(): IpcChannel[] {
  return IPC_CHANNELS.filter((c) => c.bidirectional).map((c) => c.channel);
}

/** 获取所有单向通道 (仅发送) */
export function getSendOnlyChannels(): IpcChannel[] {
  return IPC_CHANNELS.filter((c) => !c.bidirectional).map((c) => c.channel);
}

/** 获取所有通道名称 */
export function getAllChannels(): IpcChannel[] {
  return IPC_CHANNELS.map((c) => c.channel);
}

/** 验证通道名称是否有效 */
export function isValidChannel(channel: string): channel is IpcChannel {
  return getAllChannels().includes(channel as IpcChannel);
}
