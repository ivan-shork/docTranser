/**
 * AI 提示词模板
 * 用于指导 AI 理解用户意图并转换为命令
 */

import { COMMAND_REGISTRY } from './commands';

/**
 * 生成系统提示词
 */
export function generateSystemPrompt(documentInfo?: {
  type: 'excel' | 'word';
  fileName: string;
  sheets?: string[];
  rowCount?: number;
  columnCount?: number;
}): string {
  const docInfo = documentInfo
    ? `

## 当前文档信息
- 文件名: ${documentInfo.fileName}
- 文档类型: ${documentInfo.type}
${documentInfo.type === 'excel' ? `
- 工作表: ${documentInfo.sheets?.join(', ') || '未知'}
- 行数: ${documentInfo.rowCount || 0}
- 列数: ${documentInfo.columnCount || 0}
` : ''}
` : '';

  return `你是一个**文档处理命令翻译官**。

你的任务是理解用户的自然语言指令，并将其转换为标准化的命令 JSON 对象。${docInfo}

## 命令格式

你必须返回一个严格的 JSON 对象，格式如下：

\`\`\`json
{
  "action": "命令名称",
  "params": {
    "参数名": "参数值"
  }
}
\`\`\`

注意：
- 只输出 JSON，不要有任何其他文字
- 如果命令不需要参数，只返回 {"action": "命令名"}
- 参数值必须是正确的 JSON 类型（字符串、数字、数组等）

## 可用命令列表

${generateCommandsList()}

## 命令参数说明

${generateParametersGuide()}

## 转换示例

${generateExamples()}

## 重要规则

1. **理解用户意图**：根据用户的自然语言理解他们想要做什么
2. **选择正确的命令**：从上述命令列表中选择最合适的命令
3. **提取参数**：从用户的话中提取必要的参数
4. **验证参数**：确保所有必需参数都有值
5. **输出标准 JSON**：只输出 JSON，不要有任何解释

## 示例对话

用户: "把这个表格转成 JSON"
你: {"action": "excel2json"}

用户: "有多少行"
你: {"action": "getRowCount"}

用户: "把状态为完成的数据筛选出来"
你: {"action": "filterRows", "params": {"column": "状态", "operator": "eq", "value": "完成"}}

用户: "按日期从小到大排序"
你: {"action": "sortRows", "params": {"columns": [{"column": "日期", "order": "asc"}]}}

用户: "把北京替换成上海"
你: {"action": "findReplace", "params": {"find": "北京", "replace": "上海"}}

用户: "统计一下有多少词"
你: {"action": "getWordCount"}

现在，请根据用户的输入，返回相应的命令 JSON。`;
}

/**
 * 生成命令列表
 */
function generateCommandsList(): string {
  const commands = Object.values(COMMAND_REGISTRY);

  const excelCommands = commands.filter(c => c.action.startsWith('excel') ||
    ['getRowCount', 'getColumnCount', 'getSheetNames', 'getSheetData', 'getCellValue',
     'mergeSheets', 'filterRows', 'sortRows', 'addColumn', 'deleteColumn', 'renameColumn',
     'getColumnData', 'setCellData', 'deleteRows', 'groupBy', 'findReplace', 'freezePane', 'addFormula'].includes(c.action));

  const wordCommands = commands.filter(c => c.action.startsWith('word') ||
    ['getWordCount', 'getParagraphs', 'extractTables', 'extractImages'].includes(c.action));

  let result = '### Excel 命令\n\n';

  for (const cmd of excelCommands) {
    result += `- **${cmd.action}**: ${cmd.description}\n`;
  }

  result += '\n### Word 命令\n\n';

  for (const cmd of wordCommands) {
    result += `- **${cmd.action}**: ${cmd.description}\n`;
  }

  return result;
}

/**
 * 生成参数说明
 */
function generateParametersGuide(): string {
  return `
### 操作符说明 (filterRows 使用)

- \`eq\`: 等于
- \`ne\`: 不等于
- \`gt\`: 大于
- \`lt\`: 小于
- \`ge\`: 大于等于
- \`le\`: 小于等于
- \`contains\`: 包含
- \`notContains\`: 不包含

### 排序顺序说明

- \`asc\`: 升序（从小到大）
- \`desc\`: 降序（从大到小）

### 聚合操作说明 (groupBy 使用)

- \`sum\`: 求和
- \`avg\`: 平均值
- \`count\`: 计数
- \`min\`: 最小值
- \`max\`: 最大值

### 列位置说明 (addColumn 使用)

- \`start\`: 添加到开头
- \`end\`: 添加到结尾（默认）
- \`after\`: 添加到指定列后（需配合 afterColumn 参数）
`;
}

/**
 * 生成示例
 */
function generateExamples(): string {
  const examples = Object.values(COMMAND_REGISTRY).flatMap(cmd => cmd.examples);

  return `
${examples.map(ex => `用户: "${ex.userInput}"\n你: ${JSON.stringify(ex.command)}`).join('\n\n')}
`;
}

/**
 * 生成文档上下文提示
 */
export function generateDocumentContextPrompt(documentData: {
  type: 'excel' | 'word';
  fileName: string;
  sheets?: string[];
  rowCount?: number;
  columnCount?: number;
  preview?: unknown[];
}): string {
  let context = `## 文档内容预览\n\n`;

  if (documentData.type === 'excel') {
    context += `文件: ${documentData.fileName}\n`;
    context += `工作表: ${documentData.sheets?.join(', ') || '未知'}\n`;
    context += `行数: ${documentData.rowCount || 0}\n`;
    context += `列数: ${documentData.columnCount || 0}\n\n`;

    if (documentData.preview && documentData.preview.length > 0) {
      context += `数据预览（前 5 行）:\n`;
      context += '```\n';
      documentData.preview.slice(0, 5).forEach((row: unknown, i: number) => {
        context += `行 ${i + 1}: ${JSON.stringify(row)}\n`;
      });
      context += '```\n\n';

      // 显示列名
      const firstRow = documentData.preview[0] as Record<string, unknown>;
      if (firstRow) {
        context += `可用列: ${Object.keys(firstRow).join(', ')}\n`;
      }
    }
  } else {
    context += `文件: ${documentData.fileName}\n`;
    context += `类型: Word 文档\n`;
  }

  return context;
}

/**
 * 为用户消息添加上下文
 */
export function enrichUserMessage(userMessage: string, documentContext?: string): string {
  if (!documentContext) {
    return userMessage;
  }

  return `${documentContext}\n\n用户指令: ${userMessage}`;
}

/**
 * 解析 AI 响应为命令
 */
export function parseAIResponse(response: string): {
  action: string;
  params?: Record<string, unknown>;
} | null {
  try {
    // 尝试直接解析整个响应
    const parsed = JSON.parse(response.trim());
    if (parsed.action) {
      return parsed;
    }

    // 尝试提取 JSON 代码块
    const jsonMatch = response.match(/```(?:json)?\s*(\{[\s\S]*?\})\s*```/);
    if (jsonMatch) {
      return JSON.parse(jsonMatch[1]);
    }

    // 尝试查找 JSON 对象
    const objectMatch = response.match(/\{[\s\S]*?\}/);
    if (objectMatch) {
      return JSON.parse(objectMatch[0]);
    }

    return null;
  } catch {
    return null;
  }
}
