/**
 * DocumentViewer 组件
 * 用于显示文档预览
 */

import type { DocumentData } from '../../../shared/types/ipc';

interface DocumentViewerProps {
  documentData: DocumentData | null;
  onClose?: () => void;
}

export function DocumentViewer({ documentData, onClose }: DocumentViewerProps) {
  if (!documentData) {
    return null;
  }

  const isExcel = documentData.type === 'excel';
  const isWord = documentData.type === 'word';

  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      height: '100%',
      backgroundColor: 'white',
      borderRadius: '8px',
      overflow: 'hidden',
    }}>
      {/* 头部 */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '16px 20px',
        borderBottom: '1px solid #e5e7eb',
        backgroundColor: '#f9fafb',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          {/* 文件图标 */}
          <div style={{
            width: '40px',
            height: '40px',
            borderRadius: '8px',
            backgroundColor: isExcel ? '#10b981' : '#3b82f6',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'white',
            fontWeight: 'bold',
            fontSize: '14px',
          }}>
            {isExcel ? 'XLS' : 'DOC'}
          </div>

          {/* 文件信息 */}
          <div>
            <h3 style={{
              margin: 0,
              fontSize: '16px',
              fontWeight: '600',
              color: '#111827',
            }}>
              {documentData.fileInfo.name}
            </h3>
            <p style={{
              margin: '2px 0 0 0',
              fontSize: '12px',
              color: '#6b7280',
            }}>
              {documentData.metadata?.rowCount && `行数: ${documentData.metadata.rowCount}`}
              {documentData.metadata?.columnCount && ` | 列数: ${documentData.metadata.columnCount}`}
            </p>
          </div>
        </div>

        {/* 关闭按钮 */}
        {onClose && (
          <button
            onClick={onClose}
            style={{
              padding: '8px 16px',
              backgroundColor: 'white',
              border: '1px solid #d1d5db',
              borderRadius: '6px',
              fontSize: '14px',
              color: '#374151',
              cursor: 'pointer',
              transition: 'all 0.2s',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.backgroundColor = '#f3f4f6';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.backgroundColor = 'white';
            }}
          >
            关闭
          </button>
        )}
      </div>

      {/* 内容区域 */}
      <div style={{
        flex: 1,
        overflow: 'auto',
        padding: '20px',
      }}>
        {isExcel && documentData.rows && (
          <ExcelPreview data={documentData} />
        )}

        {isWord && documentData.content && (
          <WordPreview data={documentData} />
        )}
      </div>
    </div>
  );
}

// Excel 预览
function ExcelPreview({ data }: { data: DocumentData }) {
  const rows = data.rows || [];
  const sheets = data.sheets || [];

  if (rows.length === 0) {
    return (
      <div style={{
        textAlign: 'center',
        padding: '40px',
        color: '#9ca3af',
      }}>
        <svg
          width="48"
          height="48"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          style={{ marginBottom: '16px' }}
        >
          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
          <polyline points="7 10 12 15 17 10" />
          <line x1="12" y1="15" x2="12" y2="3" />
        </svg>
        <p>工作表为空</p>
      </div>
    );
  }

  // 获取所有列名
  const columns = Object.keys(rows[0] as object);

  return (
    <div>
      {/* 工作表标签 */}
      <div style={{
        display: 'flex',
        gap: '8px',
        marginBottom: '16px',
        paddingBottom: '12px',
        borderBottom: '1px solid #e5e7eb',
      }}>
        {sheets.map((sheet, index) => (
          <span
            key={sheet}
            style={{
              padding: '6px 12px',
              backgroundColor: index === 0 ? '#dbeafe' : '#f3f4f6',
              borderRadius: '6px',
              fontSize: '13px',
              color: index === 0 ? '#1e40af' : '#6b7280',
              fontWeight: index === 0 ? '500' : '400',
            }}
          >
            {sheet}
          </span>
        ))}
      </div>

      {/* 数据表格 */}
      <div style={{
        overflow: 'auto',
        border: '1px solid #e5e7eb',
        borderRadius: '8px',
      }}>
        <table style={{
          width: '100%',
          borderCollapse: 'collapse',
          fontSize: '13px',
        }}>
          <thead style={{
            backgroundColor: '#f9fafb',
            position: 'sticky',
            top: 0,
          }}>
            <tr>
              <th style={{
                padding: '10px 12px',
                textAlign: 'left',
                fontWeight: '600',
                color: '#374151',
                borderBottom: '1px solid #e5e7eb',
                backgroundColor: '#f9fafb',
              }}>
                #
              </th>
              {columns.map((col) => (
                <th
                  key={col}
                  style={{
                    padding: '10px 12px',
                    textAlign: 'left',
                    fontWeight: '600',
                    color: '#374151',
                    borderBottom: '1px solid #e5e7eb',
                    backgroundColor: '#f9fafb',
                  }}
                >
                  {col}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.slice(0, 100).map((row, index) => (
              <tr
                key={index}
                style={{
                  backgroundColor: index % 2 === 0 ? 'white' : '#f9fafb',
                }}
              >
                <td style={{
                  padding: '8px 12px',
                  borderBottom: '1px solid #e5e7eb',
                  color: '#9ca3af',
                  fontSize: '12px',
                }}>
                  {index + 1}
                </td>
                {columns.map((col) => (
                  <td
                    key={col}
                    style={{
                      padding: '8px 12px',
                      borderBottom: '1px solid #e5e7eb',
                      color: '#374151',
                    }}
                  >
                    {String((row as Record<string, unknown>)[col] ?? '')}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {rows.length > 100 && (
        <p style={{
          marginTop: '12px',
          fontSize: '12px',
          color: '#6b7280',
          textAlign: 'center',
        }}>
          显示前 100 行，共 {rows.length} 行
        </p>
      )}
    </div>
  );
}

// Word 预览
function WordPreview({ data }: { data: DocumentData }) {
  const content = data.content || '';

  return (
    <div style={{
      maxWidth: '800px',
      margin: '0 auto',
    }}>
      <div style={{
        padding: '32px',
        backgroundColor: 'white',
        borderRadius: '8px',
        boxShadow: '0 1px 3px rgba(0, 0, 0, 0.1)',
      }}>
        <pre style={{
          margin: 0,
          whiteSpace: 'pre-wrap',
          wordWrap: 'break-word',
          fontFamily: 'Georgia, serif',
          fontSize: '15px',
          lineHeight: '1.8',
          color: '#374151',
        }}>
          {content}
        </pre>
      </div>
    </div>
  );
}
