/**
 * 共享常量定义
 */

// ==================== 应用常量 ====================

/** 应用名称 */
export const APP_NAME = 'DocTranser';

/** 应用版本 */
export const APP_VERSION = '0.1.0';

// ==================== 文件类型常量 ====================

/** 支持的文件扩展名 */
export const SUPPORTED_EXTENSIONS = ['.xlsx', '.xls', '.docx'] as const;

/** 支持的 MIME 类型 */
export const SUPPORTED_MIME_TYPES = [
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', // .xlsx
  'application/vnd.ms-excel', // .xls
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document', // .docx
] as const;

/** Excel 文件扩展名 */
export const EXCEL_EXTENSIONS = ['.xlsx', '.xls'] as const;

/** Word 文件扩展名 */
export const WORD_EXTENSIONS = ['.docx'] as const;

/** 最大文件大小 (50MB) */
export const MAX_FILE_SIZE = 50 * 1024 * 1024;

// ==================== MIME 类型映射 ====================

/** 扩展名到 MIME 类型的映射 */
export const EXTENSION_TO_MIME: Record<string, string> = {
  '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  '.xls': 'application/vnd.ms-excel',
  '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
};

/** 文件类型检测 */
export function getFileType(extension: string): 'excel' | 'word' | null {
  const ext = extension.toLowerCase();
  if (EXCEL_EXTENSIONS.includes(ext as any)) {
    return 'excel';
  }
  if (WORD_EXTENSIONS.includes(ext as any)) {
    return 'word';
  }
  return null;
}

// ==================== Claude CLI 常量 ====================

/** Claude CLI 命令名称 */
export const CLAUDE_COMMAND = 'claude';

/** Claude CLI 最低版本要求 */
export const CLAUDE_MIN_VERSION = '1.0.0';

// ==================== 工作空间常量 ====================

/** 工作空间目录名称 */
export const WORKSPACE_DIR = 'workspace';

/** 工作空间子目录 */
export const WORKSPACE_DIRS = {
  UPLOADS: 'uploads',
  PROCESSED: 'processed',
  TEMP: 'temp',
} as const;

// ==================== UI 常量 ====================

/** 默认窗口宽度 */
export const DEFAULT_WINDOW_WIDTH = 1200;

/** 默认窗口高度 */
export const DEFAULT_WINDOW_HEIGHT = 800;

/** 最小窗口宽度 */
export const MIN_WINDOW_WIDTH = 800;

/** 最小窗口高度 */
export const MIN_WINDOW_HEIGHT = 600;

// ==================== 错误消息 ====================

/** 错误消息常量 */
export const ERROR_MESSAGES = {
  FILE_TOO_LARGE: `文件大小超过限制 (${MAX_FILE_SIZE / 1024 / 1024}MB)`,
  FILE_TYPE_NOT_SUPPORTED: '不支持的文件类型。请上传 Excel (.xlsx, .xls) 或 Word (.docx) 文件。',
  FILE_READ_FAILED: '文件读取失败',
  FILE_NOT_FOUND: '文件不存在',
  CLAUDE_NOT_INSTALLED: '未检测到 Claude CLI 安装',
  CLAUDE_SESSION_FAILED: 'Claude 会话启动失败',
  NODEJS_NOT_FOUND: '未检测到 Node.js 安装',
  PROCESS_FAILED: '文档处理失败',
  UNKNOWN_ERROR: '发生未知错误',
} as const;
