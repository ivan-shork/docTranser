/**
 * DependencyChecker 服务
 * 负责检测和安装应用所需的依赖（Node.js 和 Claude CLI）
 */

import { app, BrowserWindow } from 'electron';
import { createWriteStream } from 'fs';
import { mkdir } from 'fs/promises';
import { join } from 'path';
import { execSync } from 'child_process';
import https from 'https';
import which from 'which';
import type { DependencyStatus, AllDependenciesStatus, InstallProgress } from '../../shared/types/ipc';

// ==================== 常量定义 ====================

/** Claude CLI 下载 URL 模板 */
const CLAUDE_DOWNLOAD_URLS = {
  win32: 'https://github.com/anthropics/claude-code/releases/latest/download/claude-code-x64.exe',
  darwin: {
    arm64: 'https://github.com/anthropics/claude-code/releases/latest/download/claude-code-aarch64-apple-darwin',
    x64: 'https://github.com/anthropics/claude-code/releases/latest/download/claude-code-x64-apple-darwin',
  },
  linux: 'https://github.com/anthropics/claude-code/releases/latest/download/claude-code-x64-unknown-linux-gnu',
} as const;

/** Claude CLI npm 包名 */
const CLAUDE_NPM_PACKAGE = '@anthropic-ai/claude-code';

// ==================== 辅助函数 ====================

/**
 * 获取平台特定的 Claude CLI 下载 URL
 */
function getClaudeDownloadUrl(): string {
  const platform = process.platform as keyof typeof CLAUDE_DOWNLOAD_URLS;

  if (platform === 'darwin') {
    const arch = process.arch as 'arm64' | 'x64';
    return CLAUDE_DOWNLOAD_URLS.darwin[arch] || CLAUDE_DOWNLOAD_URLS.darwin.x64;
  }

  return CLAUDE_DOWNLOAD_URLS[platform] || CLAUDE_DOWNLOAD_URLS.linux;
}

/**
 * 执行命令并返回输出
 */
function executeCommand(command: string, args: string[]): { stdout: string; stderr: string } {
  try {
    const stdout = execSync(`${command} ${args.join(' ')}`, {
      shell: true,
      encoding: 'utf-8',
    } as any);
    return { stdout: stdout || '', stderr: '' };
  } catch (error) {
    return { stdout: '', stderr: error instanceof Error ? error.message : 'Unknown error' };
  }
}

/**
 * 获取主窗口（用于发送事件）
 */
function getMainWindow(): BrowserWindow | null {
  const windows = BrowserWindow.getAllWindows();
  return windows.length > 0 ? windows[0] : null;
}

/**
 * 发送安装进度事件
 */
function sendProgress(progress: InstallProgress): void {
  const mainWindow = getMainWindow();
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('dependency-install-progress', progress);
  }
}

// ==================== Node.js 检测 ====================

/**
 * 检测 Node.js 安装状态
 */
function checkNodeJs(): DependencyStatus {
  return {
    type: 'nodejs',
    installed: true,
    version: process.version,
    path: process.execPath,
  };
}

// ==================== Claude CLI 检测 ====================

/**
 * 检测 Claude CLI native 安装
 */
function checkClaudeNative(): DependencyStatus | null {
  const result = executeCommand('claude', ['--version']);

  if (result.stdout.includes('claude')) {
    // 尝试获取可执行文件路径
    let claudePath: string | undefined;
    try {
      claudePath = which.sync('claude');
    } catch {
      // 无法获取路径，可能不是系统级别的安装
    }

    return {
      type: 'claude-native',
      installed: true,
      version: result.stdout.trim(),
      path: claudePath,
    };
  }

  return null;
}

/**
 * 检测 Claude CLI npm 全局安装
 */
function checkClaudeNpmGlobal(): DependencyStatus | null {
  const result = executeCommand('npm', ['list', '-g', '--depth=0', CLAUDE_NPM_PACKAGE]);

  if (result.stdout.includes(CLAUDE_NPM_PACKAGE)) {
    let claudePath: string | undefined;
    try {
      claudePath = which.sync('claude');
    } catch {
      // npm 全局安装可能不在 PATH 中
      try {
        const npmRoot = executeCommand('npm', ['root', '-g']);
        claudePath = join(npmRoot.stdout.trim(), '.bin', 'claude');
      } catch {
        // 忽略错误
      }
    }

    return {
      type: 'claude-npm',
      installed: true,
      version: 'npm-global',
      path: claudePath,
    };
  }

  return null;
}

/**
 * 检测 Claude CLI 在 PATH 中
 */
function checkClaudePath(): DependencyStatus | null {
  try {
    const claudePath = which.sync('claude');

    // 验证可执行
    const result = executeCommand(claudePath, ['--version']);
    if (result.stdout.includes('claude')) {
      return {
        type: 'claude-path',
        installed: true,
        version: result.stdout.trim(),
        path: claudePath,
      };
    }
  } catch {
    // 不在 PATH 中或不可执行
  }

  return null;
}

/**
 * 检测 Claude CLI 安装状态
 * 按优先级检测: native > npm-global > PATH
 */
function checkClaude(): DependencyStatus {
  // 1. 检查 native 安装
  const nativeCheck = checkClaudeNative();
  if (nativeCheck) {
    return nativeCheck;
  }

  // 2. 检查 npm 全局安装
  const npmCheck = checkClaudeNpmGlobal();
  if (npmCheck) {
    return npmCheck;
  }

  // 3. 检查 PATH
  const pathCheck = checkClaudePath();
  if (pathCheck) {
    return pathCheck;
  }

  // 未找到任何安装
  return {
    type: 'claude-native',
    installed: false,
  };
}

// ==================== 依赖安装 ====================

/**
 * 下载文件
 */
function downloadFile(
  url: string,
  outputPath: string,
  onProgress?: (percent: number) => void
): Promise<void> {
  return new Promise((resolve, reject) => {
    const file = createWriteStream(outputPath);
    let downloadedBytes = 0;
    let totalBytes = 0;

    https.get(url, (response) => {
      // 处理重定向
      if (response.statusCode === 301 || response.statusCode === 302) {
        const redirectUrl = response.headers.location;
        if (redirectUrl) {
          file.close();
          return downloadFile(redirectUrl, outputPath, onProgress).then(resolve).catch(reject);
        }
      }

      // 检查响应状态
      if (response.statusCode !== 200) {
        file.close();
        reject(new Error(`Download failed with status ${response.statusCode}`));
        return;
      }

      // 获取文件大小（用于进度报告）
      totalBytes = parseInt(response.headers['content-length'] || '0', 10);

      response.pipe(file);

      response.on('data', (chunk: Buffer) => {
        downloadedBytes += chunk.length;
        if (totalBytes > 0 && onProgress) {
          onProgress(Math.floor((downloadedBytes / totalBytes) * 100));
        }
      });

      file.on('finish', () => {
        file.close();
        resolve();
      });

      file.on('error', (err) => {
        file.close();
        reject(err);
      });
    }).on('error', (err) => {
      file.close();
      reject(err);
    });
  });
}

/**
 * 安装 Claude CLI
 */
async function installClaude(): Promise<void> {
  const platform = process.platform;
  const userDataPath = app.getPath('userData');
  const installDir = join(userDataPath, 'claude-cli');

  // 确保安装目录存在
  await mkdir(installDir, { recursive: true });

  sendProgress({
    stage: 'downloading',
    percent: 0,
    message: '正在下载 Claude CLI...',
  });

  try {
    if (platform === 'win32') {
      // Windows: 下载 .exe 文件
      const downloadUrl = getClaudeDownloadUrl();
      const exePath = join(installDir, 'claude.exe');

      await downloadFile(downloadUrl, exePath, (percent) => {
        sendProgress({
          stage: 'downloading',
          percent,
          message: `正在下载 Claude CLI... ${percent}%`,
        });
      });

      sendProgress({
        stage: 'installing',
        percent: 100,
        message: '安装完成！',
      });
    } else if (platform === 'darwin' || platform === 'linux') {
      // macOS/Linux: 下载二进制文件（直接可执行）
      const downloadUrl = getClaudeDownloadUrl();
      const binaryPath = join(installDir, 'claude');

      await downloadFile(downloadUrl, binaryPath, (percent) => {
        sendProgress({
          stage: 'downloading',
          percent,
          message: `正在下载 Claude CLI... ${percent}%`,
        });
      });

      sendProgress({
        stage: 'installing',
        percent: 90,
        message: '正在设置权限...',
      });

      // 设置可执行权限
      execSync(`chmod +x "${binaryPath}"`, { shell: true, encoding: 'utf-8' } as any);

      sendProgress({
        stage: 'installing',
        percent: 100,
        message: '安装完成！',
      });
    } else {
      throw new Error(`Unsupported platform: ${platform}`);
    }
  } catch (error) {
    sendProgress({
      stage: 'error',
      percent: 0,
      message: '安装失败',
      error: error instanceof Error ? error.message : String(error),
    });
    throw error;
  }
}

/**
 * 安装依赖
 */
async function installDependency(type: string): Promise<void> {
  if (type === 'claude-native' || type === 'claude-npm' || type === 'claude-path') {
    await installClaude();
  } else {
    throw new Error(`Cannot install dependency type: ${type}`);
  }
}

// ==================== 公共 API ====================

/**
 * 检查所有依赖状态
 */
function checkAllDependencies(): AllDependenciesStatus {
  const nodejs = checkNodeJs();
  const claude = checkClaude();

  const canProceed = nodejs.installed && claude.installed;

  return {
    nodejs,
    claude,
    canProceed,
  };
}

// ==================== 导出 ====================

export const DependencyChecker = {
  checkAllDependencies,
  installDependency,
  checkNodeJs,
  checkClaude,
};

export type { DependencyStatus, AllDependenciesStatus, InstallProgress };
