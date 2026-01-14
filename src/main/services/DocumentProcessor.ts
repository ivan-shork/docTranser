/**
 * DocumentProcessor 服务
 * 负责解析和处理 Excel 和 Word 文档
 * 支持命令式操作，可被 AI 调用
 */

import { readFile as fsReadFile, writeFile as fsWriteFile, mkdir } from 'fs/promises';
import { existsSync } from 'fs';
import { join } from 'path';
import xlsx from 'xlsx';
import mammoth from 'mammoth';
import TurndownService from 'turndown';
import type { DocumentData, FileInfo } from '../../shared/types/ipc';
import { getFileType, SUPPORTED_EXTENSIONS, WORKSPACE_DIR, WORKSPACE_DIRS } from '../../shared/constants';
import type {
  AICommand,
  CommandResult,
  ExcelAction,
  WordAction,
  SupportedAction
} from '../../shared/types/commands';
import { COMMAND_REGISTRY, validateCommand } from '../../shared/types/commands';
import { app } from 'electron';

// ==================== 常量定义 ====================

/** 最大文件大小 (50MB) */
const MAX_FILE_SIZE = 50 * 1024 * 1024;

/** Excel 读取选项 */
const EXCEL_READ_OPTIONS: xlsx.Sheet2JSONOpts = {
  defval: '',
  blankrows: false,
};

// ==================== 工作空间管理 ====================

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

/**
 * 保存处理后的文件
 */
async function saveProcessedFile(content: string, fileName: string): Promise<string> {
  await ensureWorkspaceDirs();
  const outputPath = join(getWorkspacePath(), WORKSPACE_DIRS.PROCESSED, fileName);
  await fsWriteFile(outputPath, content, 'utf-8');
  return outputPath;
}

// ==================== Excel 工具函数 ====================

/**
 * 读取 Excel 工作簿
 */
async function readWorkbook(filePath: string): Promise<xlsx.WorkBook> {
  const buffer = await fsReadFile(filePath);
  return xlsx.read(buffer, { type: 'buffer' });
}

/**
 * 读取工作表数据
 */
function readSheetData(workbook: xlsx.WorkBook, sheetName: string, limit?: number): unknown[] {
  const worksheet = workbook.Sheets[sheetName];
  const data = xlsx.utils.sheet_to_json(worksheet, EXCEL_READ_OPTIONS);
  return limit ? data.slice(0, limit) : data;
}

/**
 * 将数据写入工作表
 */
function writeSheetData(workbook: xlsx.WorkBook, sheetName: string, data: unknown[]): void {
  const worksheet = xlsx.utils.json_to_sheet(data);
  workbook.Sheets[sheetName] = worksheet;
}

/**
 * 创建新工作簿
 */
function createWorkbook(data: Record<string, unknown[]>): xlsx.WorkBook {
  const workbook = xlsx.utils.book_new();

  for (const [sheetName, sheetData] of Object.entries(data)) {
    const worksheet = xlsx.utils.json_to_sheet(sheetData);
    xlsx.utils.book_append_sheet(workbook, worksheet, sheetName);
  }

  return workbook;
}

/**
 * 保存工作簿
 */
async function saveWorkbook(workbook: xlsx.WorkBook, outputPath: string): Promise<void> {
  xlsx.writeFile(workbook, outputPath);
}

// ==================== Excel 命令处理器 ====================

/**
 * Excel 命令处理器映射
 */
const ExcelHandlers: Record<ExcelAction, (filePath: string, params?: Record<string, unknown>) => Promise<CommandResult>> = {
  // 基础转换
  excel2json: async (filePath: string, params) => {
    const workbook = await readWorkbook(filePath);
    const result: Record<string, unknown[]> = {};
    const sheetName = params?.sheet as string || workbook.SheetNames[0];

    // 如果指定了工作表，只转换该表；否则转换所有表
    if (params?.sheet) {
      result[sheetName] = readSheetData(workbook, sheetName);
    } else {
      for (const name of workbook.SheetNames) {
        result[name] = readSheetData(workbook, name);
      }
    }

    const jsonContent = JSON.stringify(result, null, 2);
    const fileName = params?.sheet ? `${sheetName}.json` : `${Date.now()}.json`;
    const outputPath = await saveProcessedFile(jsonContent, fileName);

    return {
      success: true,
      data: { json: result, outputPath },
      message: `成功转换为 JSON，保存至 ${outputPath}`
    };
  },

  excel2csv: async (filePath: string, params) => {
    const workbook = await readWorkbook(filePath);
    const sheetName = params?.sheet as string || workbook.SheetNames[0];
    const worksheet = workbook.Sheets[sheetName];
    const delimiter = params?.delimiter as string || ',';

    let csv = xlsx.utils.sheet_to_csv(worksheet);
    if (delimiter !== ',') {
      csv = csv.replace(/,/g, delimiter);
    }

    const outputPath = await saveProcessedFile(csv, `${sheetName}.csv`);

    return {
      success: true,
      data: { csv, outputPath },
      message: `成功将 ${sheetName} 转换为 CSV，保存至 ${outputPath}`
    };
  },

  excel2html: async (filePath: string, params) => {
    const workbook = await readWorkbook(filePath);
    const sheetName = params?.sheet as string || workbook.SheetNames[0];
    const worksheet = workbook.Sheets[sheetName];
    const html = xlsx.utils.sheet_to_html(worksheet);

    const outputPath = await saveProcessedFile(html, `${sheetName}.html`);

    return {
      success: true,
      data: { html, outputPath },
      message: `成功将 ${sheetName} 转换为 HTML 表格，保存至 ${outputPath}`
    };
  },

  excel2xlsx: async (filePath: string) => {
    // Excel 格式转换通常不需要，xlsx 库已经统一处理
    return {
      success: true,
      message: 'Excel 文件已是标准格式'
    };
  },

  // 数据信息
  getRowCount: async (filePath: string, params) => {
    const workbook = await readWorkbook(filePath);
    const sheetName = params?.sheet as string || workbook.SheetNames[0];
    const worksheet = workbook.Sheets[sheetName];
    const data = xlsx.utils.sheet_to_json(worksheet, EXCEL_READ_OPTIONS);

    return {
      success: true,
      data: { count: data.length, sheet: sheetName },
      message: `${sheetName} 共有 ${data.length} 行`
    };
  },

  getColumnCount: async (filePath: string, params) => {
    const workbook = await readWorkbook(filePath);
    const sheetName = params?.sheet as string || workbook.SheetNames[0];
    const worksheet = workbook.Sheets[sheetName];
    const data = xlsx.utils.sheet_to_json(worksheet, EXCEL_READ_OPTIONS);
    const columnCount = data.length > 0 ? Object.keys(data[0] as object).length : 0;

    return {
      success: true,
      data: { count: columnCount, sheet: sheetName },
      message: `${sheetName} 共有 ${columnCount} 列`
    };
  },

  getSheetNames: async (filePath: string) => {
    const workbook = await readWorkbook(filePath);

    return {
      success: true,
      data: workbook.SheetNames,
      message: `共有 ${workbook.SheetNames.length} 个工作表`
    };
  },

  getSheetData: async (filePath: string, params) => {
    const workbook = await readWorkbook(filePath);
    const sheetName = params?.sheet as string;
    const limit = params?.limit as number;

    if (!sheetName) {
      return { success: false, error: '缺少工作表名称参数' };
    }

    if (!workbook.SheetNames.includes(sheetName)) {
      return { success: false, error: `工作表 "${sheetName}" 不存在` };
    }

    const data = readSheetData(workbook, sheetName, limit);

    return {
      success: true,
      data: { sheet: sheetName, rows: data, count: data.length },
      message: `成功获取 ${sheetName} 的 ${data.length} 行数据`
    };
  },

  getCellValue: async (filePath: string, params) => {
    const workbook = await readWorkbook(filePath);
    const sheetName = params?.sheet as string || workbook.SheetNames[0];
    const cell = params?.cell as string;

    if (!cell) {
      return { success: false, error: '缺少单元格参数' };
    }

    const worksheet = workbook.Sheets[sheetName];
    const cellData = worksheet[cell];

    return {
      success: true,
      data: { cell, value: cellData ? cellData.v : null, sheet: sheetName },
      message: `${sheetName}!${cell} 的值为 ${cellData ? cellData.v : '空'}`
    };
  },

  // 数据操作
  mergeSheets: async (filePath: string, params) => {
    const sheets = params?.sheets as string[];
    const targetSheet = params?.targetSheet as string || '合并表';

    if (!sheets || sheets.length === 0) {
      return { success: false, error: '缺少要合并的工作表列表' };
    }

    const workbook = await readWorkbook(filePath);
    const mergedData: unknown[] = [];

    for (const sheetName of sheets) {
      if (!workbook.SheetNames.includes(sheetName)) {
        return { success: false, error: `工作表 "${sheetName}" 不存在` };
      }
      const data = readSheetData(workbook, sheetName);
      mergedData.push(...data);
    }

    // 创建新的工作表
    const newWorksheet = xlsx.utils.json_to_sheet(mergedData);

    // 删除已存在的目标工作表
    if (workbook.SheetNames.includes(targetSheet)) {
      delete workbook.Sheets[targetSheet];
    }

    workbook.Sheets[targetSheet] = newWorksheet;
    workbook.SheetNames.push(targetSheet);

    const outputPath = join(getWorkspacePath(), WORKSPACE_DIRS.PROCESSED, `merged_${Date.now()}.xlsx`);
    await saveWorkbook(workbook, outputPath);

    return {
      success: true,
      data: { outputPath, sheet: targetSheet, rowCount: mergedData.length },
      message: `成功合并 ${sheets.length} 个工作表到 "${targetSheet}"，共 ${mergedData.length} 行`
    };
  },

  filterRows: async (filePath: string, params) => {
    const workbook = await readWorkbook(filePath);
    const sheetName = params?.sheet as string || workbook.SheetNames[0];
    const column = params?.column as string;
    const operator = params?.operator as string;
    const value = params?.value;

    if (!column || !operator) {
      return { success: false, error: '缺少过滤条件参数' };
    }

    const data = readSheetData(workbook, sheetName);
    const filteredData = data.filter((row: unknown) => {
      const rowValue = (row as Record<string, unknown>)[column];
      return compareValues(rowValue, operator, value);
    });

    // 创建新的工作簿
    const newWorkbook = createWorkbook({ [sheetName]: filteredData });
    const outputPath = join(getWorkspacePath(), WORKSPACE_DIRS.PROCESSED, `filtered_${Date.now()}.xlsx`);
    await saveWorkbook(newWorkbook, outputPath);

    return {
      success: true,
      data: { outputPath, rowCount: filteredData.length },
      message: `过滤后剩余 ${filteredData.length} 行，保存至 ${outputPath}`
    };
  },

  sortRows: async (filePath: string, params) => {
    const workbook = await readWorkbook(filePath);
    const sheetName = params?.sheet as string || workbook.SheetNames[0];
    const sortColumns = params?.columns as Array<{ column: string; order: 'asc' | 'desc' }>;

    if (!sortColumns || sortColumns.length === 0) {
      return { success: false, error: '缺少排序列参数' };
    }

    const data = readSheetData(workbook, sheetName);

    const sortedData = data.sort((a: unknown, b: unknown) => {
      for (const sortCol of sortColumns) {
        const aVal = (a as Record<string, unknown>)[sortCol.column];
        const bVal = (b as Record<string, unknown>)[sortCol.column];
        const comparison = compareValuesBasic(aVal, bVal);

        if (comparison !== 0) {
          return sortCol.order === 'desc' ? -comparison : comparison;
        }
      }
      return 0;
    });

    const newWorkbook = createWorkbook({ [sheetName]: sortedData });
    const outputPath = join(getWorkspacePath(), WORKSPACE_DIRS.PROCESSED, `sorted_${Date.now()}.xlsx`);
    await saveWorkbook(newWorkbook, outputPath);

    return {
      success: true,
      data: { outputPath },
      message: `按 ${sortColumns.map(c => c.column).join(', ')} 排序完成`
    };
  },

  addColumn: async (filePath: string, params) => {
    const workbook = await readWorkbook(filePath);
    const sheetName = params?.sheet as string || workbook.SheetNames[0];
    const columnName = params?.columnName as string;
    const defaultValue = params?.defaultValue;
    const position = params?.position as string || 'end';
    const afterColumn = params?.afterColumn as string;

    if (!columnName) {
      return { success: false, error: '缺少列名参数' };
    }

    const data = readSheetData(workbook, sheetName);
    const newData = data.map((row: unknown) => {
      const rowObj = row as Record<string, unknown>;
      if (position === 'start') {
        return { [columnName]: defaultValue, ...rowObj };
      } else if (position === 'after' && afterColumn) {
        const newRow: Record<string, unknown> = {};
        for (const [key, val] of Object.entries(rowObj)) {
          newRow[key] = val;
          if (key === afterColumn) {
            newRow[columnName] = defaultValue;
          }
        }
        return newRow;
      } else {
        return { ...rowObj, [columnName]: defaultValue };
      }
    });

    writeSheetData(workbook, sheetName, newData);
    const outputPath = join(getWorkspacePath(), WORKSPACE_DIRS.PROCESSED, `modified_${Date.now()}.xlsx`);
    await saveWorkbook(workbook, outputPath);

    return {
      success: true,
      data: { outputPath },
      message: `成功添加列 "${columnName}"`
    };
  },

  deleteColumn: async (filePath: string, params) => {
    const workbook = await readWorkbook(filePath);
    const sheetName = params?.sheet as string || workbook.SheetNames[0];
    const columnName = params?.columnName as string;

    if (!columnName) {
      return { success: false, error: '缺少列名参数' };
    }

    const data = readSheetData(workbook, sheetName);
    const newData = data.map((row: unknown) => {
      const rowObj = { ...row } as Record<string, unknown>;
      delete rowObj[columnName];
      return rowObj;
    });

    writeSheetData(workbook, sheetName, newData);
    const outputPath = join(getWorkspacePath(), WORKSPACE_DIRS.PROCESSED, `modified_${Date.now()}.xlsx`);
    await saveWorkbook(workbook, outputPath);

    return {
      success: true,
      data: { outputPath },
      message: `成功删除列 "${columnName}"`
    };
  },

  renameColumn: async (filePath: string, params) => {
    const workbook = await readWorkbook(filePath);
    const sheetName = params?.sheet as string || workbook.SheetNames[0];
    const oldName = params?.oldName as string;
    const newName = params?.newName as string;

    if (!oldName || !newName) {
      return { success: false, error: '缺少列名参数' };
    }

    const data = readSheetData(workbook, sheetName);
    const newData = data.map((row: unknown) => {
      const rowObj = row as Record<string, unknown>;
      if (oldName in rowObj) {
        rowObj[newName] = rowObj[oldName];
        delete rowObj[oldName];
      }
      return rowObj;
    });

    writeSheetData(workbook, sheetName, newData);
    const outputPath = join(getWorkspacePath(), WORKSPACE_DIRS.PROCESSED, `modified_${Date.now()}.xlsx`);
    await saveWorkbook(workbook, outputPath);

    return {
      success: true,
      data: { outputPath },
      message: `成功将 "${oldName}" 重命名为 "${newName}"`
    };
  },

  getColumnData: async (filePath: string, params) => {
    const workbook = await readWorkbook(filePath);
    const sheetName = params?.sheet as string || workbook.SheetNames[0];
    const columnName = params?.columnName as string;

    if (!columnName) {
      return { success: false, error: '缺少列名参数' };
    }

    const data = readSheetData(workbook, sheetName);
    const columnData = data.map((row: unknown) => (row as Record<string, unknown>)[columnName]);

    return {
      success: true,
      data: { column: columnName, values: columnData },
      message: `成功获取 "${columnName}" 列的 ${columnData.length} 个值`
    };
  },

  setCellData: async (filePath: string, params) => {
    const workbook = await readWorkbook(filePath);
    const sheetName = params?.sheet as string || workbook.SheetNames[0];
    const cell = params?.cell as string;
    const value = params?.value;

    if (!cell) {
      return { success: false, error: '缺少单元格参数' };
    }

    const worksheet = workbook.Sheets[sheetName];
    worksheet[cell] = { v: value };

    const outputPath = join(getWorkspacePath(), WORKSPACE_DIRS.PROCESSED, `modified_${Date.now()}.xlsx`);
    await saveWorkbook(workbook, outputPath);

    return {
      success: true,
      data: { outputPath },
      message: `成功设置 ${sheetName}!${cell} = ${value}`
    };
  },

  deleteRows: async (filePath: string, params) => {
    const workbook = await readWorkbook(filePath);
    const sheetName = params?.sheet as string || workbook.SheetNames[0];
    const rowsParam = params?.rows;

    if (!rowsParam) {
      return { success: false, error: '缺少行参数' };
    }

    const data = readSheetData(workbook, sheetName);
    const rowsToDelete = new Set<number>();

    if (Array.isArray(rowsParam)) {
      rowsParam.forEach((r: unknown) => {
        if (typeof r === 'number') {
          rowsToDelete.add(r - 1); // 转换为 0-index
        } else if (typeof r === 'object') {
          const range = r as { from: number; to: number };
          for (let i = range.from - 1; i < range.to; i++) {
            rowsToDelete.add(i);
          }
        }
      });
    }

    const newData = data.filter((_, index) => !rowsToDelete.has(index));

    writeSheetData(workbook, sheetName, newData);
    const outputPath = join(getWorkspacePath(), WORKSPACE_DIRS.PROCESSED, `modified_${Date.now()}.xlsx`);
    await saveWorkbook(workbook, outputPath);

    return {
      success: true,
      data: { outputPath, deletedCount: rowsToDelete.size },
      message: `成功删除 ${rowsToDelete.size} 行`
    };
  },

  groupBy: async (filePath: string, params) => {
    const workbook = await readWorkbook(filePath);
    const sheetName = params?.sheet as string || workbook.SheetNames[0];
    const columns = params?.columns as string[];
    const aggregates = params?.aggregate as Array<{ column: string; operation: string }>;

    if (!columns || columns.length === 0) {
      return { success: false, error: '缺少分组列参数' };
    }

    const data = readSheetData(workbook, sheetName);
    const groups: Record<string, unknown[]> = {};

    // 分组
    data.forEach((row: unknown) => {
      const rowObj = row as Record<string, unknown>;
      const key = columns.map(col => rowObj[col]).join('|');
      if (!groups[key]) {
        groups[key] = [];
      }
      groups[key].push(row);
    });

    // 聚合
    const result = Object.entries(groups).map(([key, rows]) => {
      const groupObj: Record<string, unknown> = {};
      columns.forEach((col, i) => {
        groupObj[col] = key.split('|')[i];
      });

      if (aggregates) {
        aggregates.forEach(agg => {
          const values = rows.map((r: unknown) => {
            const val = (r as Record<string, unknown>)[agg.column];
            return typeof val === 'number' ? val : 0;
          });

          const aggKey = `${agg.column}_${agg.operation}`;
          switch (agg.operation) {
            case 'sum':
              groupObj[aggKey] = values.reduce((a, b) => a + b, 0);
              break;
            case 'avg':
              groupObj[aggKey] = values.reduce((a, b) => a + b, 0) / values.length;
              break;
            case 'count':
              groupObj[aggKey] = rows.length;
              break;
            case 'min':
              groupObj[aggKey] = Math.min(...values);
              break;
            case 'max':
              groupObj[aggKey] = Math.max(...values);
              break;
          }
        });
      }

      return groupObj;
    });

    const newWorkbook = createWorkbook({ [`${sheetName}_分组`]: result });
    const outputPath = join(getWorkspacePath(), WORKSPACE_DIRS.PROCESSED, `grouped_${Date.now()}.xlsx`);
    await saveWorkbook(newWorkbook, outputPath);

    return {
      success: true,
      data: { outputPath, groupCount: result.length },
      message: `成功分组为 ${result.length} 组`
    };
  },

  findReplace: async (filePath: string, params) => {
    const workbook = await readWorkbook(filePath);
    const sheetName = params?.sheet as string || workbook.SheetNames[0];
    const find = params?.find as string;
    const replace = params?.replace as string;
    const column = params?.column as string;

    if (!find) {
      return { success: false, error: '缺少查找内容参数' };
    }

    const data = readSheetData(workbook, sheetName);
    let count = 0;

    const newData = data.map((row: unknown) => {
      const rowObj = row as Record<string, unknown>;

      if (column) {
        // 只在指定列中替换
        const val = rowObj[column];
        if (typeof val === 'string' && val.includes(find)) {
          rowObj[column] = val.replace(new RegExp(find, 'g'), replace);
          count++;
        }
      } else {
        // 在所有列中替换
        for (const [key, val] of Object.entries(rowObj)) {
          if (typeof val === 'string' && val.includes(find)) {
            rowObj[key] = val.replace(new RegExp(find, 'g'), replace);
            count++;
          }
        }
      }

      return rowObj;
    });

    writeSheetData(workbook, sheetName, newData);
    const outputPath = join(getWorkspacePath(), WORKSPACE_DIRS.PROCESSED, `modified_${Date.now()}.xlsx`);
    await saveWorkbook(workbook, outputPath);

    return {
      success: true,
      data: { outputPath, replaceCount: count },
      message: `成功替换 ${count} 处`
    };
  },

  freezePane: async (filePath: string, params) => {
    const workbook = await readWorkbook(filePath);
    const sheetName = params?.sheet as string || workbook.SheetNames[0];
    const row = params?.row as number;
    const column = params?.column as number;

    const worksheet = workbook.Sheets[sheetName];

    if (row && column) {
      worksheet['!freeze'] = { xSplit: column - 1, ySplit: row - 1 };
    } else if (row) {
      worksheet['!freeze'] = { xSplit: 0, ySplit: row - 1 };
    } else if (column) {
      worksheet['!freeze'] = { xSplit: column - 1, ySplit: 0 };
    }

    const outputPath = join(getWorkspacePath(), WORKSPACE_DIRS.PROCESSED, `modified_${Date.now()}.xlsx`);
    await saveWorkbook(workbook, outputPath);

    return {
      success: true,
      data: { outputPath },
      message: `成功冻结窗格`
    };
  },

  addFormula: async (filePath: string, params) => {
    const workbook = await readWorkbook(filePath);
    const sheetName = params?.sheet as string || workbook.SheetNames[0];
    const cell = params?.cell as string;
    const formula = params?.formula as string;

    if (!cell || !formula) {
      return { success: false, error: '缺少单元格或公式参数' };
    }

    const worksheet = workbook.Sheets[sheetName];
    worksheet[cell] = { f: formula.replace(/^=/, '') };

    const outputPath = join(getWorkspacePath(), WORKSPACE_DIRS.PROCESSED, `modified_${Date.now()}.xlsx`);
    await saveWorkbook(workbook, outputPath);

    return {
      success: true,
      data: { outputPath },
      message: `成功在 ${cell} 添加公式`
    };
  }
};

// ==================== Word 命令处理器 ====================

/**
 * Word 命令处理器映射
 */
const WordHandlers: Record<WordAction, (filePath: string, params?: Record<string, unknown>) => Promise<CommandResult>> = {
  word2text: async (filePath: string) => {
    const buffer = await fsReadFile(filePath);
    const result = await mammoth.extractRawText({ buffer });
    const outputPath = await saveProcessedFile(result.value, `document_${Date.now()}.txt`);

    return {
      success: true,
      data: { text: result.value, outputPath },
      message: '成功将 Word 转换为纯文本'
    };
  },

  word2html: async (filePath: string) => {
    const buffer = await fsReadFile(filePath);
    const result = await mammoth.convertToHtml({ buffer });
    const outputPath = await saveProcessedFile(result.value, `document_${Date.now()}.html`);

    return {
      success: true,
      data: { html: result.value, outputPath },
      message: '成功将 Word 转换为 HTML'
    };
  },

  word2markdown: async (filePath: string) => {
    const buffer = await fsReadFile(filePath);
    const htmlResult = await mammoth.convertToHtml({ buffer });

    const turndownService = new TurndownService({
      headingStyle: 'atx',
      codeBlockStyle: 'fenced'
    });
    const markdown = turndownService.turndown(htmlResult.value);

    const outputPath = await saveProcessedFile(markdown, `document_${Date.now()}.md`);

    return {
      success: true,
      data: { markdown, outputPath },
      message: '成功将 Word 转换为 Markdown'
    };
  },

  getWordCount: async (filePath: string) => {
    const buffer = await fsReadFile(filePath);
    const result = await mammoth.extractRawText({ buffer });
    const text = result.value;

    const words = text.split(/\s+/).filter(w => w.length > 0).length;
    const chars = text.length;
    const charsNoSpaces = text.replace(/\s/g, '').length;
    const paragraphs = text.split(/\n\n+/).filter(p => p.trim().length > 0).length;

    return {
      success: true,
      data: { words, chars, charsNoSpaces, paragraphs },
      message: `文档统计：${words} 词，${chars} 字符，${paragraphs} 段落`
    };
  },

  getParagraphs: async (filePath: string, params) => {
    const buffer = await fsReadFile(filePath);
    const result = await mammoth.extractRawText({ buffer });
    const text = result.value;

    const paragraphs = text.split(/\n\n+/).filter(p => p.trim().length > 0);
    const maxCount = params?.maxCount as number;
    const resultParagraphs = maxCount ? paragraphs.slice(0, maxCount) : paragraphs;

    return {
      success: true,
      data: { paragraphs: resultParagraphs, count: resultParagraphs.length },
      message: `成功获取 ${resultParagraphs.length} 个段落`
    };
  },

  extractTables: async (filePath: string) => {
    const buffer = await fsReadFile(filePath);
    const result = await mammoth.convertToHtml({ buffer });

    // 使用简单的正则表达式提取 HTML 表格
    const tableRegex = /<table[^>]*>([\s\S]*?)<\/table>/gi;
    const tables = result.value.match(tableRegex) || [];

    return {
      success: true,
      data: { tables, count: tables.length },
      message: `成功提取 ${tables.length} 个表格`
    };
  },

  extractImages: async (filePath: string) => {
    // mammoth 不直接支持图片提取，这里返回占位符
    return {
      success: true,
      data: { images: [], count: 0 },
      message: '图片提取功能需要额外实现'
    };
  },

  findReplace: async (filePath: string, params) => {
    const buffer = await fsReadFile(filePath);
    const result = await mammoth.extractRawText({ buffer });

    const find = params?.find as string;
    const replace = params?.replace as string;

    if (!find) {
      return { success: false, error: '缺少查找内容参数' };
    }

    const regex = new RegExp(find, 'gi');
    const newText = result.value.replace(regex, replace);
    const count = (result.value.match(regex) || []).length;

    const outputPath = await saveProcessedFile(newText, `document_${Date.now()}.txt`);

    return {
      success: true,
      data: { outputPath, replaceCount: count },
      message: `成功替换 ${count} 处`
    };
  }
};

// ==================== 辅助函数 ====================

/**
 * 比较两个值
 */
function compareValues(a: unknown, operator: string, b: unknown): boolean {
  switch (operator) {
    case 'eq':
      return a === b;
    case 'ne':
      return a !== b;
    case 'gt':
      return typeof a === 'number' && typeof b === 'number' && a > b;
    case 'lt':
      return typeof a === 'number' && typeof b === 'number' && a < b;
    case 'ge':
      return typeof a === 'number' && typeof b === 'number' && a >= b;
    case 'le':
      return typeof a === 'number' && typeof b === 'number' && a <= b;
    case 'contains':
      return typeof a === 'string' && a.includes(String(b));
    case 'notContains':
      return typeof a === 'string' && !a.includes(String(b));
    default:
      return false;
  }
}

/**
 * 基础值比较
 */
function compareValuesBasic(a: unknown, b: unknown): number {
  if (a === b) return 0;
  if (a == null) return -1;
  if (b == null) return 1;

  if (typeof a === 'number' && typeof b === 'number') {
    return a - b;
  }

  const aStr = String(a);
  const bStr = String(b);
  return aStr.localeCompare(bStr);
}

// ==================== 通用处理 ====================

/**
 * 解析文档
 */
async function parseDocument(filePath: string): Promise<DocumentData> {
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
    size: 0,
    lastModified: Date.now(),
  };

  if (fileType === 'excel') {
    const workbook = await readWorkbook(filePath);
    const sheets = workbook.SheetNames;
    const firstSheet = workbook.Sheets[sheets[0]];
    const rows = xlsx.utils.sheet_to_json(firstSheet, EXCEL_READ_OPTIONS);
    const rowCount = rows.length;
    const columnCount = rows.length > 0 ? Object.keys(rows[0] as object).length : 0;

    return {
      type: 'excel',
      fileInfo,
      rows: rows.slice(0, 100),
      sheets,
      metadata: { rowCount, columnCount },
    };
  } else if (fileType === 'word') {
    const buffer = await fsReadFile(filePath);
    const result = await mammoth.extractRawText({ buffer });

    return {
      type: 'word',
      fileInfo,
      content: result.value,
      metadata: {},
    };
  }

  throw new Error(`不支持的文件类型: ${fileType}`);
}

/**
 * 执行命令
 */
async function executeCommand(filePath: string, command: AICommand): Promise<CommandResult> {
  // 验证命令
  if (!validateCommand(command)) {
    return {
      success: false,
      error: `无效的命令: ${command.action}`
    };
  }

  // 获取文件类型
  const ext = filePath.slice(filePath.lastIndexOf('.')).toLowerCase();
  const fileType = getFileType(ext);

  if (!fileType) {
    return {
      success: false,
      error: `不支持的文件类型: ${ext}`
    };
  }

  try {
    // 根据文件类型执行对应的命令
    if (fileType === 'excel') {
      const handler = ExcelHandlers[command.action as ExcelAction];
      if (handler) {
        return await handler(filePath, command.params);
      }
    } else if (fileType === 'word') {
      const handler = WordHandlers[command.action as WordAction];
      if (handler) {
        return await handler(filePath, command.params);
      }
    }

    return {
      success: false,
      error: `命令 "${command.action}" 不支持此文件类型`
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : String(error)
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
  parseDocument,
  getDocumentPreview,
  executeCommand,
};

// 导出命令注册表供 AI 使用
export { COMMAND_REGISTRY, validateCommand };
export type { AICommand, CommandResult, SupportedAction };
