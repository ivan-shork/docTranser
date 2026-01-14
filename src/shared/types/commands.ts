/**
 * 命令系统类型定义
 * 定义 AI 与系统之间的命令通信协议
 */

// ==================== 命令结构 ====================

/**
 * AI 输出的命令格式
 */
export interface AICommand {
  action: string;
  params?: Record<string, unknown>;
}

/**
 * 命令执行结果
 */
export interface CommandResult {
  success: boolean;
  data?: unknown;
  message?: string;
  error?: string;
}

// ==================== Excel 命令 ====================

/**
 * Excel 命令动作类型
 */
export type ExcelAction =
  // 基础转换
  | 'excel2json'        // Excel 转 JSON
  | 'excel2csv'         // Excel 转 CSV
  | 'excel2html'        // Excel 转 HTML 表格
  | 'excel2xlsx'        // Excel 转换格式

  // 数据信息
  | 'getRowCount'       // 获取行数
  | 'getColumnCount'    // 获取列数
  | 'getSheetNames'     // 获取工作表名称列表
  | 'getSheetData'      // 获取指定工作表数据
  | 'getCellValue'      // 获取单元格值

  // 数据操作
  | 'mergeSheets'       // 合并多个工作表
  | 'filterRows'        // 按条件过滤行
  | 'sortRows'          // 按列排序
  | 'addColumn'         // 添加新列
  | 'deleteColumn'      // 删除列
  | 'renameColumn'      // 重命名列
  | 'getColumnData'     // 获取指定列数据
  | 'setCellData'       // 设置单元格数据
  | 'deleteRows'        // 删除指定行

  // 高级功能
  | 'groupBy'           // 按列分组
  | 'pivotTable'        // 创建数据透视
  | 'findReplace'       // 查找替换
  | 'freezePane'        // 冻结窗格
  | 'addFormula'        // 添加公式;

/**
 * Excel 命令参数类型
 */
export interface ExcelCommandParams {
  // excel2json: {}
  // excel2csv: { sheet?: string; delimiter?: string }
  // excel2html: { sheet?: string }
  excel2csv?: {
    sheet?: string;
    delimiter?: string;
  };

  // getSheetData: { sheet: string; limit?: number }
  getSheetData?: {
    sheet: string;
    limit?: number;
  };

  // getCellValue: { sheet?: string; cell: string }
  getCellValue?: {
    sheet?: string;
    cell: string;  // 如 "A1", "B2"
  };

  // mergeSheets: { sheets: string[]; targetSheet?: string }
  mergeSheets?: {
    sheets: string[];
    targetSheet?: string;
  };

  // filterRows: { sheet?: string; column: string; operator: 'eq' | 'ne' | 'gt' | 'lt' | 'contains'; value: unknown }
  filterRows?: {
    sheet?: string;
    column: string;
    operator: 'eq' | 'ne' | 'gt' | 'lt' | 'ge' | 'le' | 'contains' | 'notContains';
    value: unknown;
  };

  // sortRows: { sheet?: string; columns: Array<{ column: string; order: 'asc' | 'desc' }> }
  sortRows?: {
    sheet?: string;
    columns: Array<{
      column: string;
      order: 'asc' | 'desc';
    }>;
  };

  // addColumn: { sheet?: string; columnName: string; defaultValue?: unknown; position?: 'start' | 'end' | 'after'; afterColumn?: string }
  addColumn?: {
    sheet?: string;
    columnName: string;
    defaultValue?: unknown;
    position?: 'start' | 'end' | 'after';
    afterColumn?: string;
  };

  // deleteColumn: { sheet?: string; columnName: string }
  deleteColumn?: {
    sheet?: string;
    columnName: string;
  };

  // renameColumn: { sheet?: string; oldName: string; newName: string }
  renameColumn?: {
    sheet?: string;
    oldName: string;
    newName: string;
  };

  // getColumnData: { sheet?: string; columnName: string }
  getColumnData?: {
    sheet?: string;
    columnName: string;
  };

  // setCellData: { sheet?: string; cell: string; value: unknown }
  setCellData?: {
    sheet?: string;
    cell: string;
    value: unknown;
  };

  // deleteRows: { sheet?: string; rows: number[] | { from: number; to: number } }
  deleteRows?: {
    sheet?: string;
    rows: number[] | Array<{ from: number; to: number }>;
  };

  // groupBy: { sheet?: string; columns: string[]; aggregate?: { column: string; operation: 'sum' | 'avg' | 'count' | 'min' | 'max' } }
  groupBy?: {
    sheet?: string;
    columns: string[];
    aggregate?: Array<{
      column: string;
      operation: 'sum' | 'avg' | 'count' | 'min' | 'max';
    }>;
  };

  // findReplace: { sheet?: string; find: string | RegExp; replace: string; column?: string }
  findReplace?: {
    sheet?: string;
    find: string | RegExp;
    replace: string;
    column?: string;
  };

  // freezePane: { sheet?: string; row?: number; column?: number }
  freezePane?: {
    sheet?: string;
    row?: number;
    column?: number;
  };

  // addFormula: { sheet?: string; cell: string; formula: string }
  addFormula?: {
    sheet?: string;
    cell: string;
    formula: string;
  };
}

// ==================== Word 命令 ====================

/**
 * Word 命令动作类型
 */
export type WordAction =
  | 'word2text'         // Word 转纯文本
  | 'word2html'         // Word 转 HTML
  | 'word2markdown'     // Word 转 Markdown
  | 'getWordCount'      // 获取字数
  | 'getParagraphs'     // 获取段落列表
  | 'extractTables'     // 提取表格
  | 'extractImages'     // 提取图片
  | 'findReplace';      // 查找替换

/**
 * Word 命令参数类型
 */
export interface WordCommandParams {
  // word2text: {}
  // word2html: {}
  // getParagraphs: { maxCount?: number }

  getParagraphs?: {
    maxCount?: number;
  };

  // extractTables: {}
  // findReplace: { find: string | RegExp; replace: string }
  findReplace?: {
    find: string | RegExp;
    replace: string;
  };
}

// ==================== 命令映射 ====================

/**
 * 所有支持的命令动作
 */
export type SupportedAction = ExcelAction | WordAction;

/**
 * 命令描述 - 用于 AI 提示词
 */
export interface CommandDescription {
  action: SupportedAction;
  description: string;
  params?: {
    [key: string]: {
      type: string;
      description: string;
      required: boolean;
      default?: unknown;
    };
  };
  examples: Array<{
    userInput: string;
    command: AICommand;
  }>;
}

/**
 * 命令注册表
 */
export const COMMAND_REGISTRY: Record<SupportedAction, CommandDescription> = {
  // Excel 基础转换
  excel2json: {
    action: 'excel2json',
    description: '将 Excel 文件转换为 JSON 格式',
    examples: [
      {
        userInput: '把这个 Excel 转成 JSON',
        command: { action: 'excel2json' }
      },
      {
        userInput: '导出为 JSON',
        command: { action: 'excel2json' }
      }
    ]
  },

  excel2csv: {
    action: 'excel2csv',
    description: '将 Excel 文件转换为 CSV 格式',
    params: {
      sheet: {
        type: 'string',
        description: '工作表名称（可选，默认第一个工作表）',
        required: false
      },
      delimiter: {
        type: 'string',
        description: '分隔符（可选，默认逗号）',
        required: false,
        default: ','
      }
    },
    examples: [
      {
        userInput: '把 Excel 转成 CSV',
        command: { action: 'excel2csv' }
      },
      {
        userInput: '把 Sheet2 导出为 CSV，用分号分隔',
        command: { action: 'excel2csv', params: { sheet: 'Sheet2', delimiter: ';' } }
      }
    ]
  },

  excel2html: {
    action: 'excel2html',
    description: '将 Excel 转换为 HTML 表格',
    examples: [
      {
        userInput: '把 Excel 转成 HTML 表格',
        command: { action: 'excel2html' }
      }
    ]
  },

  // Excel 数据信息
  getRowCount: {
    action: 'getRowCount',
    description: '获取 Excel 的行数',
    examples: [
      {
        userInput: '这个表格有多少行',
        command: { action: 'getRowCount' }
      },
      {
        userInput: '统计行数',
        command: { action: 'getRowCount' }
      }
    ]
  },

  getColumnCount: {
    action: 'getColumnCount',
    description: '获取 Excel 的列数',
    examples: [
      {
        userInput: '有多少列',
        command: { action: 'getColumnCount' }
      }
    ]
  },

  getSheetNames: {
    action: 'getSheetNames',
    description: '获取所有工作表名称',
    examples: [
      {
        userInput: '有哪些工作表',
        command: { action: 'getSheetNames' }
      },
      {
        userInput: '显示所有 sheet',
        command: { action: 'getSheetNames' }
      }
    ]
  },

  getSheetData: {
    action: 'getSheetData',
    description: '获取指定工作表的数据',
    params: {
      sheet: {
        type: 'string',
        description: '工作表名称',
        required: true
      },
      limit: {
        type: 'number',
        description: '返回的最大行数（可选）',
        required: false
      }
    },
    examples: [
      {
        userInput: '获取 Sheet2 的数据',
        command: { action: 'getSheetData', params: { sheet: 'Sheet2' } }
      },
      {
        userInput: '查看销售表的 10 行数据',
        command: { action: 'getSheetData', params: { sheet: '销售表', limit: 10 } }
      }
    ]
  },

  getCellValue: {
    action: 'getCellValue',
    description: '获取指定单元格的值',
    params: {
      sheet: {
        type: 'string',
        description: '工作表名称（可选）',
        required: false
      },
      cell: {
        type: 'string',
        description: '单元格位置，如 A1, B2',
        required: true
      }
    },
    examples: [
      {
        userInput: 'A1 单元格是什么',
        command: { action: 'getCellValue', params: { cell: 'A1' } }
      },
      {
        userInput: '看看 Sheet2 的 C5',
        command: { action: 'getCellValue', params: { sheet: 'Sheet2', cell: 'C5' } }
      }
    ]
  },

  // Excel 数据操作
  mergeSheets: {
    action: 'mergeSheets',
    description: '合并多个工作表',
    params: {
      sheets: {
        type: 'array',
        description: '要合并的工作表名称列表',
        required: true
      },
      targetSheet: {
        type: 'string',
        description: '目标工作表名称（可选）',
        required: false
      }
    },
    examples: [
      {
        userInput: '把 Sheet1 和 Sheet2 合并',
        command: { action: 'mergeSheets', params: { sheets: ['Sheet1', 'Sheet2'] } }
      },
      {
        userInput: '合并所有工作表到新表',
        command: { action: 'mergeSheets', params: { sheets: ['Sheet1', 'Sheet2', 'Sheet3'], targetSheet: '合并表' } }
      }
    ]
  },

  filterRows: {
    action: 'filterRows',
    description: '按条件过滤行',
    params: {
      sheet: {
        type: 'string',
        description: '工作表名称（可选）',
        required: false
      },
      column: {
        type: 'string',
        description: '列名',
        required: true
      },
      operator: {
        type: 'string',
        description: '操作符：eq(等于), ne(不等于), gt(大于), lt(小于), ge(大于等于), le(小于等于), contains(包含), notContains(不包含)',
        required: true
      },
      value: {
        type: 'any',
        description: '比较值',
        required: true
      }
    },
    examples: [
      {
        userInput: '筛选出状态为完成的数据',
        command: { action: 'filterRows', params: { column: '状态', operator: 'eq', value: '完成' } }
      },
      {
        userInput: '只保留金额大于100的行',
        command: { action: 'filterRows', params: { column: '金额', operator: 'gt', value: 100 } }
      },
      {
        userInput: '过滤包含"北京"的记录',
        command: { action: 'filterRows', params: { column: '城市', operator: 'contains', value: '北京' } }
      }
    ]
  },

  sortRows: {
    action: 'sortRows',
    description: '按列排序',
    params: {
      sheet: {
        type: 'string',
        description: '工作表名称（可选）',
        required: false
      },
      columns: {
        type: 'array',
        description: '排序列，[{column: "列名", order: "asc|desc"}]',
        required: true
      }
    },
    examples: [
      {
        userInput: '按日期排序',
        command: { action: 'sortRows', params: { columns: [{ column: '日期', order: 'asc' }] } }
      },
      {
        userInput: '按金额从大到小排序',
        command: { action: 'sortRows', params: { columns: [{ column: '金额', order: 'desc' }] } }
      },
      {
        userInput: '先按部门，再按工资排序',
        command: { action: 'sortRows', params: { columns: [{ column: '部门', order: 'asc' }, { column: '工资', order: 'desc' }] } }
      }
    ]
  },

  addColumn: {
    action: 'addColumn',
    description: '添加新列',
    params: {
      sheet: {
        type: 'string',
        description: '工作表名称（可选）',
        required: false
      },
      columnName: {
        type: 'string',
        description: '新列名',
        required: true
      },
      defaultValue: {
        type: 'any',
        description: '默认值（可选）',
        required: false
      },
      position: {
        type: 'string',
        description: '位置：start(开头), end(结尾), after(某列后)',
        required: false,
        default: 'end'
      },
      afterColumn: {
        type: 'string',
        description: '如果 position 是 after，指定在哪列后',
        required: false
      }
    },
    examples: [
      {
        userInput: '添加一列"备注"',
        command: { action: 'addColumn', params: { columnName: '备注' } }
      },
      {
        userInput: '在姓名列后面添加一列"年龄"默认0',
        command: { action: 'addColumn', params: { columnName: '年龄', defaultValue: 0, position: 'after', afterColumn: '姓名' } }
      }
    ]
  },

  deleteColumn: {
    action: 'deleteColumn',
    description: '删除列',
    params: {
      sheet: {
        type: 'string',
        description: '工作表名称（可选）',
        required: false
      },
      columnName: {
        type: 'string',
        description: '要删除的列名',
        required: true
      }
    },
    examples: [
      {
        userInput: '删除备注列',
        command: { action: 'deleteColumn', params: { columnName: '备注' } }
      }
    ]
  },

  renameColumn: {
    action: 'renameColumn',
    description: '重命名列',
    params: {
      sheet: {
        type: 'string',
        description: '工作表名称（可选）',
        required: false
      },
      oldName: {
        type: 'string',
        description: '原列名',
        required: true
      },
      newName: {
        type: 'string',
        description: '新列名',
        required: true
      }
    },
    examples: [
      {
        userInput: '把"列1"改名为"姓名"',
        command: { action: 'renameColumn', params: { oldName: '列1', newName: '姓名' } }
      }
    ]
  },

  getColumnData: {
    action: 'getColumnData',
    description: '获取指定列的所有数据',
    params: {
      sheet: {
        type: 'string',
        description: '工作表名称（可选）',
        required: false
      },
      columnName: {
        type: 'string',
        description: '列名',
        required: true
      }
    },
    examples: [
      {
        userInput: '获取姓名列的所有数据',
        command: { action: 'getColumnData', params: { columnName: '姓名' } }
      }
    ]
  },

  setCellData: {
    action: 'setCellData',
    description: '设置单元格的值',
    params: {
      sheet: {
        type: 'string',
        description: '工作表名称（可选）',
        required: false
      },
      cell: {
        type: 'string',
        description: '单元格位置，如 A1',
        required: true
      },
      value: {
        type: 'any',
        description: '新值',
        required: true
      }
    },
    examples: [
      {
        userInput: '把 A1 改成"标题"',
        command: { action: 'setCellData', params: { cell: 'A1', value: '标题' } }
      }
    ]
  },

  deleteRows: {
    action: 'deleteRows',
    description: '删除指定的行',
    params: {
      sheet: {
        type: 'string',
        description: '工作表名称（可选）',
        required: false
      },
      rows: {
        type: 'array',
        description: '要删除的行号列表，如 [1, 3, 5] 或 [{from: 1, to: 5}]',
        required: true
      }
    },
    examples: [
      {
        userInput: '删除第 3 行',
        command: { action: 'deleteRows', params: { rows: [3] } }
      },
      {
        userInput: '删除第 1 到 5 行',
        command: { action: 'deleteRows', params: { rows: [{ from: 1, to: 5 }] } }
      }
    ]
  },

  groupBy: {
    action: 'groupBy',
    description: '按列分组并聚合',
    params: {
      sheet: {
        type: 'string',
        description: '工作表名称（可选）',
        required: false
      },
      columns: {
        type: 'array',
        description: '分组列名列表',
        required: true
      },
      aggregate: {
        type: 'array',
        description: '聚合操作，[{column: "列名", operation: "sum|avg|count|min|max"}]',
        required: false
      }
    },
    examples: [
      {
        userInput: '按部门分组统计人数',
        command: { action: 'groupBy', params: { columns: ['部门'], aggregate: [{ column: '姓名', operation: 'count' }] } }
      },
      {
        userInput: '按部门分组，计算平均工资',
        command: { action: 'groupBy', params: { columns: ['部门'], aggregate: [{ column: '工资', operation: 'avg' }] } }
      }
    ]
  },

  findReplace: {
    action: 'findReplace',
    description: '查找并替换内容',
    params: {
      sheet: {
        type: 'string',
        description: '工作表名称（可选）',
        required: false
      },
      find: {
        type: 'string',
        description: '要查找的内容',
        required: true
      },
      replace: {
        type: 'string',
        description: '替换为的内容',
        required: true
      },
      column: {
        type: 'string',
        description: '限定在指定列（可选）',
        required: false
      }
    },
    examples: [
      {
        userInput: '把所有"北京"替换成"上海"',
        command: { action: 'findReplace', params: { find: '北京', replace: '上海' } }
      },
      {
        userInput: '在状态列把"完成"改成"已完成"',
        command: { action: 'findReplace', params: { find: '完成', replace: '已完成', column: '状态' } }
      }
    ]
  },

  freezePane: {
    action: 'freezePane',
    description: '冻结窗格',
    params: {
      sheet: {
        type: 'string',
        description: '工作表名称（可选）',
        required: false
      },
      row: {
        type: 'number',
        description: '冻结的行号',
        required: false
      },
      column: {
        type: 'number',
        description: '冻结的列号',
        required: false
      }
    },
    examples: [
      {
        userInput: '冻结首行',
        command: { action: 'freezePane', params: { row: 1 } }
      },
      {
        userInput: '冻结第一行和第一列',
        command: { action: 'freezePane', params: { row: 1, column: 1 } }
      }
    ]
  },

  addFormula: {
    action: 'addFormula',
    description: '添加公式到单元格',
    params: {
      sheet: {
        type: 'string',
        description: '工作表名称（可选）',
        required: false
      },
      cell: {
        type: 'string',
        description: '单元格位置',
        required: true
      },
      formula: {
        type: 'string',
        description: '公式，如 =SUM(A1:A10)',
        required: true
      }
    },
    examples: [
      {
        userInput: '在 C1 添加求和公式',
        command: { action: 'addFormula', params: { cell: 'C1', formula: '=SUM(A1:A10)' } }
      }
    ]
  },

  // Word 命令
  word2text: {
    action: 'word2text',
    description: '将 Word 文档转换为纯文本',
    examples: [
      {
        userInput: '把 Word 转成文本',
        command: { action: 'word2text' }
      }
    ]
  },

  word2html: {
    action: 'word2html',
    description: '将 Word 文档转换为 HTML',
    examples: [
      {
        userInput: '把 Word 转成 HTML',
        command: { action: 'word2html' }
      }
    ]
  },

  word2markdown: {
    action: 'word2markdown',
    description: '将 Word 文档转换为 Markdown',
    examples: [
      {
        userInput: '把 Word 转成 Markdown',
        command: { action: 'word2markdown' }
      }
    ]
  },

  getWordCount: {
    action: 'getWordCount',
    description: '获取 Word 文档的字数',
    examples: [
      {
        userInput: '统计字数',
        command: { action: 'getWordCount' }
      }
    ]
  },

  getParagraphs: {
    action: 'getParagraphs',
    description: '获取 Word 文档的段落列表',
    params: {
      maxCount: {
        type: 'number',
        description: '返回的最大段落数',
        required: false
      }
    },
    examples: [
      {
        userInput: '列出所有段落',
        command: { action: 'getParagraphs' }
      },
      {
        userInput: '显示前 10 段',
        command: { action: 'getParagraphs', params: { maxCount: 10 } }
      }
    ]
  },

  extractTables: {
    action: 'extractTables',
    description: '提取 Word 文档中的所有表格',
    examples: [
      {
        userInput: '提取所有表格',
        command: { action: 'extractTables' }
      }
    ]
  },

  extractImages: {
    action: 'extractImages',
    description: '提取 Word 文档中的所有图片',
    examples: [
      {
        userInput: '提取所有图片',
        command: { action: 'extractImages' }
      }
    ]
  }
};

/**
 * 获取命令描述
 */
export function getCommandDescription(action: SupportedAction): CommandDescription | null {
  return COMMAND_REGISTRY[action] || null;
}

/**
 * 获取所有可用命令
 */
export function getAllCommands(): CommandDescription[] {
  return Object.values(COMMAND_REGISTRY);
}

/**
 * 验证命令是否有效
 */
export function validateCommand(command: AICommand): boolean {
  return command.action in COMMAND_REGISTRY;
}
