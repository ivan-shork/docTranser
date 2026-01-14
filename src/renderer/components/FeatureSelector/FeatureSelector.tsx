/**
 * FeatureSelector 组件
 * 文档处理功能选择卡片 - 支持直接执行命令
 */

import { useState } from 'react';

/** 功能定义 */
export interface Feature {
  id: string;
  name: string;
  description: string;
  icon: string;
  category: 'conversion' | 'extraction' | 'analysis' | 'translation';
  // 直接映射到命令
  command: {
    action: string;
    params?: Record<string, unknown>;
  };
  // 是否需要 AI（有些功能可以直接执行，有些需要 AI）
  requiresAI?: boolean;
}

/** 预定义功能列表 - 直接映射到命令系统 */
export const FEATURES: Feature[] = [
  // 转换类 - 直接执行
  {
    id: 'excel-to-csv',
    name: 'Excel 转 CSV',
    description: '将 Excel 文件转换为 CSV 格式',
    icon: '📊',
    category: 'conversion',
    command: { action: 'excel2csv' },
  },
  {
    id: 'excel-to-json',
    name: 'Excel 转 JSON',
    description: '将 Excel 文件转换为 JSON 格式',
    icon: '📋',
    category: 'conversion',
    command: { action: 'excel2json' },
  },
  {
    id: 'excel-to-html',
    name: 'Excel 转 HTML',
    description: '将 Excel 转换为 HTML 表格',
    icon: '🌐',
    category: 'conversion',
    command: { action: 'excel2html' },
  },
  {
    id: 'word-to-text',
    name: 'Word 转纯文本',
    description: '提取 Word 文档的纯文本内容',
    icon: '📝',
    category: 'conversion',
    command: { action: 'word2text' },
  },
  {
    id: 'word-to-html',
    name: 'Word 转 HTML',
    description: '将 Word 文档转换为 HTML 格式',
    icon: '🌐',
    category: 'conversion',
    command: { action: 'word2html' },
  },
  {
    id: 'word-to-markdown',
    name: 'Word 转 Markdown',
    description: '将 Word 文档转换为 Markdown 格式',
    icon: '📄',
    category: 'conversion',
    command: { action: 'word2markdown' },
  },

  // 数据信息类 - 直接执行
  {
    id: 'get-row-count',
    name: '统计行数',
    description: '获取 Excel 的行数',
    icon: '📊',
    category: 'extraction',
    command: { action: 'getRowCount' },
  },
  {
    id: 'get-column-count',
    name: '统计列数',
    description: '获取 Excel 的列数',
    icon: '📈',
    category: 'extraction',
    command: { action: 'getColumnCount' },
  },
  {
    id: 'get-sheet-names',
    name: '查看工作表',
    description: '获取所有工作表名称',
    icon: '📑',
    category: 'extraction',
    command: { action: 'getSheetNames' },
  },
  {
    id: 'get-word-count',
    name: '统计字数',
    description: '获取 Word 文档的字数统计',
    icon: '📝',
    category: 'extraction',
    command: { action: 'getWordCount' },
  },
  {
    id: 'get-paragraphs',
    name: '查看段落',
    description: '获取 Word 文档的段落列表',
    icon: '📃',
    category: 'extraction',
    command: { action: 'getParagraphs' },
  },

  // 数据操作类 - 直接执行
  {
    id: 'filter-completed',
    name: '筛选已完成',
    description: '筛选状态为"完成"的数据行',
    icon: '✅',
    category: 'analysis',
    command: {
      action: 'filterRows',
      params: { column: '状态', operator: 'eq', value: '完成' }
    },
  },
  {
    id: 'sort-by-date',
    name: '按日期排序',
    description: '按日期升序排列数据',
    icon: '📅',
    category: 'analysis',
    command: {
      action: 'sortRows',
      params: { columns: [{ column: '日期', order: 'asc' }] }
    },
  },

  // AI 功能类 - 需要 AI 处理
  {
    id: 'ai-summarize',
    name: 'AI 摘要',
    description: '使用 AI 生成文档摘要',
    icon: '✨',
    category: 'translation',
    command: { action: 'summarize-content' },
    requiresAI: true,
  },
  {
    id: 'ai-translate',
    name: 'AI 翻译',
    description: '使用 AI 翻译文档内容',
    icon: '🌍',
    category: 'translation',
    command: { action: 'translate-document', params: { targetLanguage: 'en' } },
    requiresAI: true,
  },
];

/** 功能分类 */
export const FEATURE_CATEGORIES = {
  conversion: { name: '格式转换', icon: '🔄' },
  extraction: { name: '数据信息', icon: '📊' },
  analysis: { name: '数据操作', icon: '⚙️' },
  translation: { name: 'AI 功能', icon: '🤖' },
} as const;

interface FeatureSelectorProps {
  documentType?: 'excel' | 'word' | null;
  documentPath?: string;
  disabled?: boolean;
  onExecuteCommand: (command: { action: string; params?: Record<string, unknown> }) => Promise<void>;
}

export function FeatureSelector({
  documentType,
  documentPath,
  disabled = false,
  onExecuteCommand,
}: FeatureSelectorProps) {
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [selectedFeature, setSelectedFeature] = useState<string | null>(null);
  const [executingFeature, setExecutingFeature] = useState<string | null>(null);

  // 根据文档类型过滤功能
  const filteredFeatures = FEATURES.filter((feature) => {
    if (!documentType) return true;

    if (documentType === 'excel') {
      // Excel 功能
      return !feature.id.startsWith('word-') && !feature.id.startsWith('get-paragraphs') && !feature.id.startsWith('get-word-count');
    }

    if (documentType === 'word') {
      // Word 功能
      return !feature.id.startsWith('excel-') && !feature.id.startsWith('get-row-count') && !feature.id.startsWith('get-column-count') && !feature.id.startsWith('get-sheet-names') && !feature.id.includes('filter-') && !feature.id.includes('sort-');
    }

    return true;
  });

  // 获取分类列表
  const categories = Array.from(
    new Set(filteredFeatures.map((f) => f.category))
  );

  // 执行功能
  const handleFeatureClick = async (feature: Feature) => {
    if (disabled || !documentPath) return;

    setSelectedFeature(feature.id);
    setExecutingFeature(feature.id);

    try {
      await onExecuteCommand(feature.command);
    } finally {
      setExecutingFeature(null);
    }
  };

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '16px',
        height: '100%',
      }}
    >
      {/* 标题 */}
      <div>
        <h2
          style={{
            margin: '0 0 4px 0',
            fontSize: '16px',
            fontWeight: '600',
            color: '#1f2937',
          }}
        >
          功能选择
        </h2>
        <p
          style={{
            margin: 0,
            fontSize: '12px',
            color: '#6b7280',
          }}
        >
          {documentType
            ? `${documentType === 'excel' ? 'Excel' : 'Word'} · ${filteredFeatures.length} 个功能`
            : '请先上传文档'}
        </p>
      </div>

      {/* 分类筛选 - 紧凑版 */}
      {documentType && categories.length > 1 && (
        <div
          style={{
            display: 'flex',
            gap: '4px',
            flexWrap: 'wrap',
          }}
        >
          <button
            onClick={() => setSelectedCategory(null)}
            style={{
              padding: '4px 8px',
              borderRadius: '4px',
              border: '1px solid #e5e7eb',
              backgroundColor: selectedCategory === null ? '#3b82f6' : '#ffffff',
              color: selectedCategory === null ? '#ffffff' : '#374151',
              fontSize: '11px',
              fontWeight: '500',
              cursor: disabled ? 'not-allowed' : 'pointer',
              transition: 'all 0.2s',
            }}
            disabled={disabled}
          >
            全部
          </button>
          {categories.map((category) => (
            <button
              key={category}
              onClick={() => setSelectedCategory(category)}
              style={{
                padding: '4px 8px',
                borderRadius: '4px',
                border: '1px solid #e5e7eb',
                backgroundColor:
                  selectedCategory === category ? '#3b82f6' : '#ffffff',
                color: selectedCategory === category ? '#ffffff' : '#374151',
                fontSize: '11px',
                fontWeight: '500',
                cursor: disabled ? 'not-allowed' : 'pointer',
                transition: 'all 0.2s',
                display: 'flex',
                alignItems: 'center',
                gap: '4px',
              }}
              disabled={disabled}
            >
              <span>{FEATURE_CATEGORIES[category as keyof typeof FEATURE_CATEGORIES].icon}</span>
              {FEATURE_CATEGORIES[category as keyof typeof FEATURE_CATEGORIES].name}
            </button>
          ))}
        </div>
      )}

      {/* 功能卡片 - 紧凑版 */}
      {!documentType ? (
        <div
          style={{
            flex: 1,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '24px',
            color: '#9ca3af',
            backgroundColor: '#f9fafb',
            borderRadius: '8px',
            border: '1px dashed #e5e7eb',
            fontSize: '12px',
          }}
        >
          请先上传文档
        </div>
      ) : (
        <div
          style={{
            flex: 1,
            overflowY: 'auto',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))',
            gap: '8px',
            alignContent: 'start',
          }}
        >
          {filteredFeatures
            .filter((f) => !selectedCategory || f.category === selectedCategory)
            .map((feature) => (
              <button
                key={feature.id}
                onClick={() => handleFeatureClick(feature)}
                disabled={disabled || executingFeature !== null}
                style={{
                  padding: '12px',
                  borderRadius: '8px',
                  border: `1px solid ${
                    selectedFeature === feature.id ? '#3b82f6' : '#e5e7eb'
                  }`,
                  backgroundColor:
                    selectedFeature === feature.id ? '#eff6ff' : '#ffffff',
                  cursor: disabled || executingFeature !== null ? 'not-allowed' : 'pointer',
                  transition: 'all 0.2s',
                  textAlign: 'left',
                  opacity: disabled ? 0.6 : 1,
                  position: 'relative',
                }}
                onMouseEnter={(e) => {
                  if (!disabled && executingFeature === null) {
                    e.currentTarget.style.borderColor = '#3b82f6';
                    e.currentTarget.style.transform = 'translateY(-1px)';
                    e.currentTarget.style.boxShadow = '0 2px 8px rgba(0, 0, 0, 0.08)';
                  }
                }}
                onMouseLeave={(e) => {
                  if (selectedFeature !== feature.id && !disabled) {
                    e.currentTarget.style.borderColor = '#e5e7eb';
                  }
                  e.currentTarget.style.transform = 'translateY(0)';
                  e.currentTarget.style.boxShadow = 'none';
                }}
              >
                {/* 执行中指示器 */}
                {executingFeature === feature.id && (
                  <div
                    style={{
                      position: 'absolute',
                      top: '8px',
                      right: '8px',
                      width: '12px',
                      height: '12px',
                      border: '2px solid #3b82f6',
                      borderTopColor: 'transparent',
                      borderRadius: '50%',
                      animation: 'spin 1s linear infinite',
                    }}
                  />
                )}

                {/* 图标 */}
                <span
                  style={{
                    fontSize: '20px',
                    lineHeight: 1,
                    display: 'block',
                    marginBottom: '4px',
                  }}
                >
                  {feature.icon}
                </span>

                {/* 名称 */}
                <div
                  style={{
                    fontSize: '12px',
                    fontWeight: '500',
                    color: '#1f2937',
                    lineHeight: '1.3',
                    marginBottom: '2px',
                  }}
                >
                  {feature.name}
                </div>

                {/* 描述 */}
                <div
                  style={{
                    fontSize: '10px',
                    color: '#6b7280',
                    lineHeight: '1.2',
                  }}
                >
                  {feature.description}
                </div>

                {/* AI 标签 */}
                {feature.requiresAI && (
                  <span
                    style={{
                      marginTop: '4px',
                      display: 'inline-block',
                      padding: '2px 6px',
                      backgroundColor: '#fef3c7',
                      borderRadius: '3px',
                      fontSize: '9px',
                      color: '#d97706',
                      fontWeight: '500',
                    }}
                  >
                    AI
                  </span>
                )}
              </button>
            ))}
        </div>
      )}

      {/* 样式 */}
      <style>{`
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}
