/**
 * DocumentProcessor 服务
 * 负责解析和处理 Excel 和 Word 文档
 */

import { readFile as fsReadFile } from 'fs/promises';
import xlsx from 'xlsx';
import mammoth from 'mammoth';
import type { DocumentData, FileInfo } from '../../shared/types/ipc';
import { getFileType, SUPPORTED_EXTENSIONS } from '../../shared/constants';

// ==================== 常量定义 ====================

/** 最大文件大小 (50MB) */
const MAX_FILE_SIZE = 50 * 1024 * 1024;

/** Excel 读取选项 */
const EXCEL_READ_OPTIONS: xlsx.Sheet2JSONOpts = {
  defval: '',
  blankrows: false,
};

// ==================== Excel 处理 ====================

/**
 * 解析 Excel 文件
 */
async function parseExcel(filePath: string, fileInfo: FileInfo): Promise<DocumentData> {
  const buffer = await fsReadFile(filePath);

  // 读取工作簿
  const workbook = xlsx.read(buffer, { type: 'buffer' });

  // 获取所有工作表名称
  const sheets = workbook.SheetNames;

  // 读取第一个工作表作为预览
  const firstSheet = workbook.Sheets[sheets[0]];
  const rows = xlsx.utils.sheet_to_json(firstSheet, EXCEL_READ_OPTIONS) as unknown[];

  // 获取行列数
  const rowCount = rows.length;
  const columnCount = rows.length > 0 ? Object.keys(rows[0] as object).length : 0;

  return {
    type: 'excel',
    fileInfo,
    rows: rows.slice(0, 100), // 只返回前100行作为预览
    sheets,
    metadata: {
      rowCount,
      columnCount,
    },
  };
}

/**
 * 将 Excel 转换为 CSV
 */
async function excelToCsv(filePath: string): Promise<string> {
  const buffer = await fsReadFile(filePath);
  const workbook = xlsx.read(buffer, { type: 'buffer' });

  // 将第一个工作表转换为 CSV
  const firstSheetName = workbook.SheetNames[0];
  const worksheet = workbook.Sheets[firstSheetName];
  const csv = xlsx.utils.sheet_to_csv(worksheet);

  return csv;
}

/**
 * 将 Excel 转换为 JSON
 */
async function excelToJson(filePath: string): Promise<string> {
  const buffer = await fsReadFile(filePath);
  const workbook = xlsx.read(buffer, { type: 'buffer' });

  // 将所有工作表转换为 JSON
  const result: Record<string, unknown[]> = {};

  for (const sheetName of workbook.SheetNames) {
    const worksheet = workbook.Sheets[sheetName];
    const data = xlsx.utils.sheet_to_json(worksheet, EXCEL_READ_OPTIONS);
    result[sheetName] = data;
  }

  return JSON.stringify(result, null, 2);
}

/**
 * 从 Excel 数据提取摘要
 */
function summarizeExcel(documentData: DocumentData): string {
  if (documentData.type !== 'excel' || !documentData.rows || !documentData.metadata) {
    return '无法生成摘要';
  }

  const { rowCount, columnCount } = documentData.metadata;
  const sheets = documentData.sheets || [];

  return `Excel 文档包含 ${sheets.length} 个工作表：
- 当前工作表: ${sheets[0] || 'Sheet1'}
- 行数: ${rowCount}
- 列数: ${columnCount}

数据预览：
${documentData.rows.slice(0, 5).map(row => `  ${JSON.stringify(row)}`).join('\n')}`;
}

// ==================== Word 处理 ====================

/**
 * 解析 Word 文件
 */
async function parseWord(filePath: string, fileInfo: FileInfo): Promise<DocumentData> {
  const buffer = await fsReadFile(filePath);

  // 使用 mammoth 转换
  const result = await mammoth.extractRawText({ buffer });

  return {
    type: 'word',
    fileInfo,
    content: result.value,
    metadata: {
      // mammoth 不提供详细的元数据
    },
  };
}

/**
 * 将 Word 转换为纯文本
 */
async function wordToText(filePath: string): Promise<string> {
  const buffer = await fsReadFile(filePath);
  const result = await mammoth.extractRawText({ buffer });
  return result.value;
}

/**
 * 将 Word 转换为 HTML
 */
async function wordToHtml(filePath: string): Promise<string> {
  const buffer = await fsReadFile(filePath);
  const result = await mammoth.convertToHtml({ buffer });
  return result.value;
}

/**
 * 从 Word 文档提取摘要
 */
function summarizeWord(documentData: DocumentData): string {
  if (documentData.type !== 'word' || !documentData.content) {
    return '无法生成摘要';
  }

  const content = documentData.content;
  const lines = content.split('\n').filter(line => line.trim());
  const wordCount = content.split(/\s+/).length;
  const charCount = content.length;
  const previewLines = lines.slice(0, 5);

  return `Word 文档摘要：
- 字符数: ${charCount}
- 词数: ${wordCount}
- 段落数: ${lines.length}

内容预览：
${previewLines.join('\n')}`;
}

// ==================== 通用处理 ====================

/**
 * 验证文件
 */
async function validateFile(filePath: string, fileSize: number): Promise<void> {
  // 检查文件大小
  if (fileSize > MAX_FILE_SIZE) {
    throw new Error(`文件大小超过限制 (${MAX_FILE_SIZE / 1024 / 1024}MB)`);
  }

  // 检查文件扩展名
  const ext = filePath.slice(filePath.lastIndexOf('.')).toLowerCase();
  if (!SUPPORTED_EXTENSIONS.includes(ext as any)) {
    throw new Error(`不支持的文件类型: ${ext}`);
  }
}

/**
 * 解析文档
 */
async function parseDocument(filePath: string): Promise<DocumentData> {
  // 创建文件信息
  const path = require('path');
  const fileName = path.basename(filePath);
  const ext = path.extname(filePath) as any;
  const fileType = getFileType(ext);

  if (!fileType) {
    throw new Error(`不支持的文件类型: ${ext}`);
  }

  const fileInfo: FileInfo = {
    name: fileName,
    path: filePath,
    type: ext,
    size: 0, // 会在调用前设置
    lastModified: Date.now(),
  };

  // 根据文件类型解析
  if (fileType === 'excel') {
    return await parseExcel(filePath, fileInfo);
  } else if (fileType === 'word') {
    return await parseWord(filePath, fileInfo);
  }

  throw new Error(`不支持的文件类型: ${fileType}`);
}

/**
 * 处理文档（通用入口）
 */
async function processDocument(filePath: string, operation: string, params?: Record<string, unknown>): Promise<{
  success: boolean;
  outputPath?: string;
  content?: string;
  message?: string;
  error?: string;
}> {
  try {
    const fileType = getFileType(filePath.slice(filePath.lastIndexOf('.')));

    if (operation === 'parse') {
      // 解析文档
      const data = await parseDocument(filePath);
      return {
        success: true,
        content: JSON.stringify(data),
        message: '文档解析成功',
      };
    }

    if (operation === 'convert') {
      const format = params?.format as string;

      if (fileType === 'excel') {
        if (format === 'csv') {
          const csv = await excelToCsv(filePath);
          return {
            success: true,
            content: csv,
            message: 'Excel 转换为 CSV 成功',
          };
        } else if (format === 'json') {
          const json = await excelToJson(filePath);
          return {
            success: true,
            content: json,
            message: 'Excel 转换为 JSON 成功',
          };
        }
      } else if (fileType === 'word') {
        if (format === 'text') {
          const text = await wordToText(filePath);
          return {
            success: true,
            content: text,
            message: 'Word 转换为纯文本成功',
          };
        } else if (format === 'html') {
          const html = await wordToHtml(filePath);
          return {
            success: true,
            content: html,
            message: 'Word 转换为 HTML 成功',
          };
        }
      }

      return {
        success: false,
        error: `不支持的转换格式: ${format}`,
      };
    }

    if (operation === 'summarize') {
      const data = await parseDocument(filePath);
      const summary = fileType === 'excel' ? summarizeExcel(data) : summarizeWord(data);
      return {
        success: true,
        content: summary,
        message: '文档摘要生成成功',
      };
    }

    return {
      success: false,
      error: `不支持的操作: ${operation}`,
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : String(error),
    };
  }
}

/**
 * 获取文档预览
 */
async function getDocumentPreview(filePath: string): Promise<DocumentData> {
  return await parseDocument(filePath);
}

// ==================== 导出 ====================

export const DocumentProcessor = {
  processDocument,
  getDocumentPreview,
  parseDocument,
  validateFile,
  excelToCsv,
  excelToJson,
  wordToText,
  wordToHtml,
};
