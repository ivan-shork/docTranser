# DocTranser - 桌面文档处理应用实现计划

## 项目概述

一个基于 **Electron + React + TypeScript** 的跨平台桌面应用，用于处理 Excel 和 Word 文档。集成大模型 API，通过 AI 理解用户意图并执行文档处理操作。

## 技术栈

| 组件 | 技术选择 |
|------|---------|
| 桌面框架 | Electron (Node.js) |
| UI 框架 | React + TypeScript |
| 构建工具 | Electron Vite |
| 文档处理 | xlsx, mammoth |
| AI 集成 | 大模型 API (可配置) |
| 样式 | 内联样式 |

---

## 实现阶段

### ✅ 阶段 1: 项目骨架搭建
**目标**: 建立 Electron + React + TypeScript 基础项目

**任务**:
1. 初始化 Electron Vite 项目
2. 配置 TypeScript (主进程 + 渲染进程)
3. 创建项目目录结构
4. 设置 .gitignore

**验证**:
- `npm run dev` 启动 Electron 窗口
- React 组件正常渲染

### ✅ 阶段 2: IPC 通信架构
**目标**: 建立类型安全的进程间通信

**任务**:
1. 定义 IPC 通道
2. 创建 TypeScript 接口
3. 实现预加载脚本
4. 注册 IPC 处理器
5. 实现类型安全的 IPC 包装器

**关键文件**:
- `src/main/ipc/channels.ts`
- `src/shared/types/ipc.ts`
- `src/main/preload/index.ts`

**验证**:
- 发送测试消息，接收响应

### ✅ 阶段 3: 文件上传与文档处理
**目标**: 启用文档处理能力

**任务**:
1. 实现拖拽上传区域
2. 添加文件选择对话框
3. 验证文件类型 (.xlsx, .xls, .docx)
4. 实现文档解析服务
5. 解析 Excel (xlsx 库)
6. 解析 Word (mammoth 库)
7. 显示文档预览

**关键文件**:
- `src/renderer/components/FileUpload/FileUpload.tsx` ✅
- `src/renderer/components/DocumentViewer/DocumentViewer.tsx` ✅
- `src/main/services/DocumentProcessor.ts` ✅

**验证**:
- 拖拽 Excel 文件 → 接受并显示预览
- 点击选择文件 → 文件选择器打开

### ✅ 阶段 4: UI 组件开发
**目标**: 构建完整用户界面

**任务**:
1. 创建 ChatWindow 聊天界面组件 ✅
2. 创建 FeatureSelector 功能选择组件 ✅
3. 集成到 App.tsx 主应用 ✅
4. 实现视图导航（上传、功能、预览）✅

**关键文件**:
- `src/renderer/components/ChatWindow/ChatWindow.tsx` ✅
- `src/renderer/components/FeatureSelector/FeatureSelector.tsx` ✅
- `src/renderer/App.tsx` ✅

**验证**:
- 所有视图正常显示
- 导航切换正常

### ✅ 阶段 5: 大模型 API 集成
**目标**: 接入大模型 API 实现 AI 对话

**任务**:
1. 创建 AI 服务模块 ✅
2. 支持多种 API 提供商（OpenAI、Anthropic、国内模型）✅
3. 实现流式响应 ✅
4. 配置 API Key 管理 ✅
5. 添加对话历史管理 ✅

**关键文件**:
- `src/main/services/AIService.ts` ✅
- `src/shared/types/ai.ts` ✅
- `src/main/ipc/handlers.ts` (已更新) ✅
- `src/main/preload/index.ts` (已更新) ✅
- `src/renderer/components/ChatWindow/ChatWindow.tsx` (已更新) ✅

**API 接口示例**:
```typescript
interface AIServiceConfig {
  provider: 'openai' | 'anthropic' | 'custom';
  apiKey: string;
  baseURL?: string;
  model?: string;
}

interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

interface ChatResponse {
  content: string;
  done: boolean;
}
```

**验证**:
- 配置 API Key 后可以对话
- 流式响应正常显示

### ❌ 阶段 6: 意图识别与命令映射
**目标**: AI 理解用户意图并执行相应操作

**任务**:
1. 定义意图类型（格式转换、数据提取、分析等）
2. 实现意图分类器
3. 创建命令处理器
4. 扩展文档处理功能

**意图类型**:
```typescript
type Intent =
  | 'convert-excel-csv'
  | 'convert-excel-json'
  | 'convert-word-text'
  | 'convert-word-html'
  | 'extract-tables'
  | 'extract-images'
  | 'analyze-data'
  | 'summarize-document'
  | 'custom-query';
```

**关键文件**:
- `src/main/services/IntentProcessor.ts` ❌
- `src/main/services/DocumentProcessor.ts` (扩展)

**验证**:
- 用户说"转成 CSV" → 执行转换
- 用户问"有多少行" → 返回统计信息

### ❌ 阶段 7: 输出管理与工作空间
**目标**: 处理文档输出

**任务**:
1. 创建工作空间目录结构
2. 保存处理后的文件
3. 实现文件结果展示
4. 添加"在默认应用中打开"按钮
5. 实现文件清理

**工作空间结构**:
```
workspace/
├── uploads/           # 原始上传文件
├── processed/         # 处理后的文件
└── temp/             # 临时处理文件
```

**验证**:
- 处理文档 → 新文件出现在 workspace/processed
- 点击"打开" → 在默认应用中打开

### ❌ 阶段 8: 设置与配置
**目标**: 用户配置界面

**任务**:
1. 创建设置面板
2. API Key 配置
3. 模型选择
4. 工作空间路径配置
5. 导出/导入配置

**关键文件**:
- `src/renderer/components/Settings/SettingsPanel.tsx` ❌

### ❌ 阶段 9: 完善与打包
**目标**: 发布就绪

**任务**:
1. 添加错误边界
2. 改进可访问性
3. 配置 Electron Builder
4. 创建安装程序
5. 测试打包流程

---

## 关键文件列表

### 配置文件
- `package.json` ✅
- `electron.vite.config.ts` ✅
- `tsconfig.json` ✅

### 主进程关键文件
- `src/main/index.ts` ✅
- `src/main/ipc/handlers.ts` ✅
- `src/main/services/DocumentProcessor.ts` ✅
- `src/main/services/AIService.ts` ✅
- `src/main/services/IntentProcessor.ts` ❌ (新建)

### 渲染进程关键文件
- `src/renderer/App.tsx` ✅
- `src/renderer/components/ChatWindow/ChatWindow.tsx` ✅
- `src/renderer/components/FeatureSelector/FeatureSelector.tsx` ✅
- `src/renderer/components/FileUpload/FileUpload.tsx` ✅
- `src/renderer/components/DocumentViewer/DocumentViewer.tsx` ✅

### 共享类型
- `src/shared/types/ipc.ts` ✅
- `src/shared/types/ai.ts` ✅
- `src/shared/constants/index.ts` ✅

---

## 大模型 API 集成方案

### 支持的 API 提供商

1. **OpenAI** (GPT-4, GPT-3.5)
2. **Anthropic** (Claude)
3. **国内模型** (通义千问、文心一言、智谱等)

### API 调用流程

```
用户消息 → AIService
    ↓
构建请求（含系统提示词、文档上下文）
    ↓
调用 API（流式响应）
    ↓
解析响应 → 发送到渲染器
```

### 系统提示词模板

```
你是一个文档处理助手。用户上传了一个文档，你需要：
1. 理解用户的意图
2. 分析文档内容
3. 执行相应操作或提供建议

当前文档类型: {type}
文档内容: {context}

可用操作:
- 格式转换: xlsx→csv, xlsx→json, docx→txt, docx→html
- 数据提取: 提取表格、图片、元数据
- 数据分析: 统计分析、趋势识别
- 内容处理: 摘要、翻译、重写
```

---

## 技术考虑

### API 密钥管理
- 密钥存储在本地配置文件（不提交到版本控制）
- 支持环境变量覆盖
- 提供配置界面输入

### 流式响应
- 使用 Server-Sent Events 或流式 API
- 实时显示 AI 响应
- 支持中断生成

### 错误处理
- API 调用失败时显示友好错误
- 支持重试机制
- 记录错误日志

---

## 验证计划

每个阶段完成后进行验证，确保功能正常工作。

---

## 关键源文档

- [Electron Vite](https://electron-vite.org/)
- [OpenAI API](https://platform.openai.com/docs)
- [Anthropic API](https://docs.anthropic.com)
- [xlsx 文档](https://www.npmjs.com/package/xlsx)
- [mammoth 文档](https://www.npmjs.com/package/mammoth)
