# DocTranser - 桌面文档处理应用实现计划

## 项目概述

一个基于 **Electron + React + TypeScript** 的跨平台桌面应用，用于处理 Excel 和 Word 文档。集成 Claude CLI，通过 AI 智能决策调用各种 skills 来处理文档，提供零配置的开箱即用体验。

## 技术栈

| 组件 | 技术选择 |
|------|---------|
| 桌面框架 | Electron (Node.js) |
| UI 框架 | React + TypeScript |
| 构建工具 | Electron Vite |
| CLI 集成 | 运行时动态下载安装 |
| 文档处理 | xlsx, mammoth |
| 样式 | Tailwind CSS (可选) |

---

## 项目结构

```
D:\workspace\docTranser\
├── src/
│   ├── main/                    # 主进程
│   │   ├── index.ts            # 入口点
│   │   ├── ipc/                # IPC 通信
│   │   │   ├── channels.ts     # 通道定义
│   │   │   ├── handlers.ts     # 处理器
│   │   │   └── types.ts        # TypeScript 类型
│   │   ├── services/           # 业务逻辑
│   │   │   ├── ClaudeService.ts      # Claude CLI 集成
│   │   │   ├── DependencyChecker.ts  # 依赖自动安装
│   │   │   ├── DocumentProcessor.ts  # 文档处理
│   │   │   └── FileManager.ts        # 文件操作
│   │   ├── config/
│   │   │   └── constants.ts    # 常量配置
│   │   └── preload/
│   │       └── index.ts        # 预加载脚本
│   │
│   ├── renderer/               # 渲染进程 (React)
│   │   ├── App.tsx
│   │   ├── main.tsx
│   │   ├── components/
│   │   │   ├── FileUpload/     # 文件上传 (拖拽)
│   │   │   ├── DocumentViewer/ # 文档预览
│   │   │   ├── ChatInterface/  # 聊天界面
│   │   │   ├── FeatureSelector/ # 功能选择
│   │   │   ├── DependencyInstaller/ # 安装进度
│   │   │   └── ResultDisplay/  # 结果展示
│   │   ├── hooks/              # 自定义 Hooks
│   │   ├── utils/
│   │   └── styles/
│   │
│   └── shared/                 # 共享代码
│       ├── types/              # TypeScript 类型
│       └── constants/          # 共享常量
│
├── workspace/                  # 工作空间 (输出文件)
├── package.json
├── electron.vite.config.ts
├── tsconfig.json
└── README.md
```

---

## 关键依赖

### 核心框架
```json
{
  "devDependencies": {
    "electron": "^33.0.0",
    "electron-vite": "^2.3.0",
    "vite": "^5.4.0",
    "react": "^18.3.0",
    "react-dom": "^18.3.0",
    "@types/react": "^18.3.0",
    "typescript": "^5.6.0"
  }
}
```

### 文档处理
```json
{
  "dependencies": {
    "xlsx": "^0.18.5",              // Excel 处理
    "mammoth": "^1.7.0"             // Word 处理
  }
}
```

### Claude CLI 集成
```json
{
  "dependencies": {
    "execa": "^9.0.0",              // 进程执行
    "which": "^4.0.0"               // 跨平台命令检测
  }
}
```

### UI 组件
```json
{
  "dependencies": {
    "react-dropzone": "^14.2.0",    // 拖拽上传
    "lucide-react": "^0.460.0"      // 图标
  }
}
```

---

## 实现阶段

### ✅ 阶段 1: 项目骨架搭建
**目标**: 建立 Electron + React + TypeScript 基础项目

**任务**:
1. 初始化 Electron Vite 项目
2. 配置 TypeScript (主进程 + 渲染进程)
3. 创建项目目录结构
4. 配置 ESLint 和 Prettier
5. 设置 .gitignore

**验证**:
- `npm run dev` 启动 Electron 窗口
- React 组件正常渲染
- 热重载工作正常

### ✅ 阶段 2: IPC 通信架构
**目标**: 建立类型安全的进程间通信

**任务**:
1. 定义 IPC 通道 (`src/main/ipc/channels.ts`)
2. 创建 TypeScript 接口 (`src/shared/types/ipc.ts`)
3. 实现预加载脚本 (`src/main/preload/index.ts`)
4. 注册 IPC 处理器
5. 实现类型安全的 IPC 包装器

**关键文件**:
- `src/main/ipc/channels.ts`
- `src/shared/types/ipc.ts`
- `src/main/preload/index.ts`

**验证**:
- 发送测试消息，接收响应
- TypeScript 自动补全工作

### ✅ 阶段 3: 依赖检查与自动安装
**目标**: 零配置启动体验

**任务**:
1. 实现 Node.js 检测
2. 实现 Claude CLI 检测 (native/npm-global/PATH)
3. 创建下载机制
4. 实现进度报告
5. 构建安装弹窗 UI
6. 错误处理与重试逻辑

**检测优先级**:
```
1. 检查 native 安装: claude --version
2. 检查 npm 全局: npm list -g @anthropic-ai/claude-code
3. 检查 PATH: where claude (Windows) / which claude (Unix)
4. 如果未找到: 触发安装程序
```

**关键文件**:
- `src/main/services/DependencyChecker.ts` ✅
- `src/renderer/components/InstallationModal/InstallationModal.tsx` ✅
- `src/renderer/components/DependencyChecker/DependencyChecker.tsx` ✅

**验证**:
- 无 Claude 安装时显示安装弹窗
- 安装进度正确显示
- 安装完成后进入主界面

### ✅ 阶段 4: 文件上传与文档处理
**目标**: 启用文档处理能力

**任务**:
1. 实现拖拽上传区域 (react-dropzone)
2. 添加文件选择对话框
3. 验证文件类型 (.xlsx, .xls, .docx)
4. 实现文档解析服务
5. 解析 Excel (xlsx 库)
6. 解析 Word (mammoth 库)
7. 显示文档预览

**支持的文件类型**:
```typescript
const ALLOWED_TYPES = [
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', // .xlsx
  'application/vnd.ms-excel', // .xls
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document', // .docx
];
```

**关键文件**:
- `src/renderer/components/FileUpload/FileUpload.tsx` ✅
- `src/renderer/components/DocumentViewer/DocumentViewer.tsx` ✅
- `src/main/services/DocumentProcessor.ts` ✅

**验证**:
- 拖拽 Excel 文件 → 接受并显示预览
- 拖拽 PDF 文件 → 拒绝并显示错误
- 点击选择文件 → 文件选择器打开

### ❌ 阶段 5: Claude CLI 集成
**目标**: 启用 AI 驱动的文档处理

**任务**:
1. 在主进程中启动 Claude CLI 子进程
2. 实现 stdin/stdout 流式传输
3. 解析流式输出并通过 IPC 发送到渲染器
4. 处理 Claude skills 调用
5. 实现聊天 UI 和流式显示
6. 将文档上下文添加到对话
7. 错误和超时处理

**子进程管理**:
```typescript
class ClaudeService {
  private process?: ChildProcess;

  startSession(documentContext: string) {
    this.process = spawn('claude', ['--interactive'], {
      env: { ...process.env, CLAUDE_CONTEXT: documentContext }
    });

    this.process.stdout?.on('data', (chunk) => {
      mainWindow.webContents.send('stream-claude-response', {
        chunk: chunk.toString(),
        done: false
      });
    });
  }

  sendMessage(message: string) {
    this.process?.stdin?.write(message + '\n');
  }
}
```

**关键文件**:
- `src/main/services/ClaudeService.ts`
- `src/renderer/components/ChatInterface/ChatWindow.tsx`

**验证**:
- 发送消息 → 流式响应
- 上传 Excel 并询问 "Summarize" → Claude 分析数据
- 调用 skill (如 /commit) → 正常执行

### ❌ 阶段 6: 功能展示与用户对话
**目标**: 引导用户使用可用功能

**任务**:
1. 定义 Excel 和 Word 的功能集
2. 创建功能卡片组件
3. 根据文档类型显示相关功能
4. 实现自然语言提示建议
5. 添加快捷操作按钮
6. 创建结果展示组件

**Excel 功能示例**:
- "Summarize this spreadsheet"
- "Create charts from this data"
- "Find patterns and anomalies"
- "Convert to CSV/JSON"

**Word 功能示例**:
- "Summarize this document"
- "Extract key points"
- "Rewrite in professional tone"
- "Translate to another language"

**关键文件**:
- `src/renderer/components/FeatureSelector/FeatureCards.tsx` ❌

**验证**:
- 上传 Excel → 显示 Excel 相关功能
- 上传 Word → 显示 Word 相关功能
- 点击功能 → Claude 执行相应操作

### ❌ 阶段 7: 输出管理与工作空间
**目标**: 处理文档输出

**任务**:
1. 创建工作空间目录结构
2. 保存处理后的文件
3. 实现文件结果展示
4. 添加 "在默认应用中打开" 按钮
5. 添加 "下载" 按钮
6. 实现文件清理
7. 跟踪处理历史

**工作空间结构**:
```
workspace/
├── uploads/           # 原始上传文件
├── processed/         # Claude 处理后的文件
└── temp/             # 临时处理文件
```

**验证**:
- 处理文档 → 新文件出现在 workspace/processed
- 点击 "打开" → 在默认应用中打开
- 点击 "下载" → 下载到下载文件夹

### ❌ 阶段 8: 完善与错误处理
**目标**: 生产就绪

**任务**:
1. 添加 React 错误边界
2. 实现全局错误处理
3. 添加加载状态
4. 改进可访问性
5. 添加工具提示
6. 实现设置面板
7. 添加应用菜单
8. 创建安装程序
9. 编写单元测试
10. 编写集成测试

### ❌ 阶段 9: 跨平台测试与打包
**目标**: 发布就绪

**任务**:
1. 在 Windows 上测试
2. 在 macOS/Linux 上测试 (如果可能)
3. 配置 Electron Builder
4. 创建 Windows 安装程序
5. 代码签名
6. 性能测试
7. 内存泄漏测试

### ❌ 阶段 10: 文档与部署
**目标**: 发布

**任务**:
1. 编写 README
2. 创建用户指南
3. 添加应用内帮助
4. 准备 GitHub 发布
5. 创建演示视频
6. 收集反馈

---

## 关键文件列表

### 配置文件
- `package.json` ✅ - 依赖和脚本
- `electron.vite.config.ts` ✅ - 构建配置
- `tsconfig.json` ✅ - TypeScript 配置

### 主进程关键文件
- `src/main/index.ts` ✅ - 主进程入口
- `src/main/ipc/channels.ts` ✅ - IPC 通道定义
- `src/main/ipc/handlers.ts` ✅ - IPC 处理器
- `src/main/ipc/types.ts` ✅ - IPC 类型定义
- `src/main/services/DependencyChecker.ts` ✅ - 依赖自动安装
- `src/main/services/ClaudeService.ts` ❌ - Claude CLI 集成
- `src/main/services/DocumentProcessor.ts` ✅ - 文档处理

### 渲染进程关键文件
- `src/renderer/App.tsx` ✅ - 根组件
- `src/renderer/components/FileUpload/FileUpload.tsx` ✅ - 文件上传
- `src/renderer/components/DocumentViewer/DocumentViewer.tsx` ✅ - 文档预览
- `src/renderer/components/ChatInterface/ChatWindow.tsx` ❌ - 聊天界面
- `src/renderer/components/DependencyChecker/DependencyChecker.tsx` ✅ - 依赖检查组件
- `src/renderer/components/InstallationModal/InstallationModal.tsx` ✅ - 安装弹窗

### 共享类型
- `src/shared/types/ipc.ts` ✅ - IPC 消息类型
- `src/shared/constants/index.ts` ✅ - 共享常量

---

## 技术考虑

### Claude CLI 自动安装
- 优先检测 native 安装
- 从官方发布页下载
- 解压到用户 AppData 目录
- 添加到当前会话 PATH
- Windows 注册表持久化

### IPC 流式响应架构
```
Renderer (React) ← IPC → Main Process (Node.js) ← Process → Claude CLI
```
- 主进程接收 Claude stdout
- 通过 IPC 发送分块到渲染器
- 渲染器实时追加显示

### 安全措施
- 启用上下文隔离
- 在主进程中验证文件
- 限制文件大小 (50MB)
- 使用经过审计的库
- 工作空间隔离

---

## 验证计划

每个阶段的验证标准在上述阶段描述中已详细列出。

---

## 关键源文档

- [Electron Vite](https://electron-vite.org/)
- [Claude Code Setup](https://code.claude.com/docs/en/setup)
- [Electron IPC 最佳实践](https://blog.logrocket.com/electron-ipc-response-request-architecture-with-typescript/)
- [React Drag & Drop 上传](https://dev.to/hexshift/implementing-drag-drop-file-uploads-in-react-without-external-libraries-1d31)
- [xlsx 文档](https://www.npmjs.com/package/xlsx)
- [mammoth 文档](https://www.npmjs.com/package/mammoth)
