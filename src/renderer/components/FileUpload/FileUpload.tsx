/**
 * FileUpload 组件
 * 支持拖拽上传和点击选择文件
 */

import { useCallback, useState } from 'react';
import type { DocumentData } from '../../../shared/types/ipc';
import { SUPPORTED_EXTENSIONS } from '../../../shared/constants';

interface FileUploadProps {
  onFileSelected: (fileData: DocumentData) => void;
  onError?: (error: string) => void;
}

export function FileUpload({ onFileSelected, onError }: FileUploadProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [fileName, setFileName] = useState<string | null>(null);

  // 验证文件类型
  const validateFileType = (fileName: string): boolean => {
    const ext = fileName.slice(fileName.lastIndexOf('.')).toLowerCase();
    return SUPPORTED_EXTENSIONS.includes(ext as any);
  };

  // 处理文件
  const handleFile = async (filePath: string, name: string) => {
    setIsLoading(true);
    setFileName(name);

    try {
      const response = await window.electronAPI.getDocumentPreview(filePath);

      if (response.status === 'error') {
        throw new Error(response.error || '文件读取失败');
      }

      if (!response.data) {
        throw new Error('未收到文件数据');
      }

      onFileSelected(response.data);
    } catch (error) {
      const message = error instanceof Error ? error.message : '文件处理失败';
      onError?.(message);
      setFileName(null);
    } finally {
      setIsLoading(false);
    }
  };

  // 处理拖拽事件
  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback(async (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);

    const files = e.dataTransfer.files;
    if (files.length === 0) return;

    const file = files[0];
    const fileName = file.name;

    if (!validateFileType(fileName)) {
      onError?.(`不支持的文件类型。请上传 ${SUPPORTED_EXTENSIONS.join(', ')} 文件。`);
      return;
    }

    // 获取文件路径（在 Electron 中，file.path 包含完整路径）
    const filePath = (file as any).path;
    if (filePath) {
      await handleFile(filePath, fileName);
    }
  }, [onFileSelected, onError]);

  // 处理点击选择
  const handleClick = useCallback(async () => {
    try {
      const result = await window.electronAPI.selectFile({
        title: '选择文档',
        filters: [
          {
            name: '支持的文档',
            extensions: ['xlsx', 'xls', 'docx'],
          },
          {
            name: 'Excel 文件',
            extensions: ['xlsx', 'xls'],
          },
          {
            name: 'Word 文件',
            extensions: ['docx'],
          },
        ],
      });

      if (result.status === 'error') {
        throw new Error(result.error || '文件选择失败');
      }

      if (!result.data) {
        return; // 用户取消了选择
      }

      const file = result.data as { name: string; path: string };
      await handleFile(file.path, file.name);
    } catch (error) {
      const message = error instanceof Error ? error.message : '文件选择失败';
      onError?.(message);
    }
  }, [handleFile, onError]);

  return (
    <div
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      onClick={handleClick}
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '48px',
        border: `2px dashed ${isDragging ? '#3b82f6' : '#d1d5db'}`,
        borderRadius: '12px',
        backgroundColor: isDragging ? '#eff6ff' : '#f9fafb',
        cursor: 'pointer',
        transition: 'all 0.2s ease',
        minHeight: '300px',
        position: 'relative',
      }}
      onMouseEnter={(e) => {
        if (!isDragging) {
          e.currentTarget.style.borderColor = '#9ca3af';
        }
      }}
      onMouseLeave={(e) => {
        if (!isDragging) {
          e.currentTarget.style.borderColor = '#d1d5db';
        }
      }}
    >
      {/* 图标 */}
      {isLoading ? (
        <div style={{
          width: '64px',
          height: '64px',
          border: '4px solid #e5e7eb',
          borderTopColor: '#3b82f6',
          borderRadius: '50%',
          animation: 'spin 1s linear infinite',
        }} />
      ) : (
        <svg
          width="64"
          height="64"
          viewBox="0 0 24 24"
          fill="none"
          stroke={isDragging ? '#3b82f6' : '#9ca3af'}
          strokeWidth="2"
          style={{ marginBottom: '16px' }}
        >
          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
          <polyline points="17 8 12 3 7 8" />
          <line x1="12" y1="3" x2="12" y2="15" />
        </svg>
      )}

      {/* 文本 */}
      {isLoading ? (
        <>
          <p style={{
            margin: '16px 0 8px 0',
            fontSize: '16px',
            fontWeight: '500',
            color: '#374151',
          }}>
            正在读取文件...
          </p>
          {fileName && (
            <p style={{
              margin: 0,
              fontSize: '14px',
              color: '#6b7280',
            }}>
              {fileName}
            </p>
          )}
        </>
      ) : (
        <>
          <p style={{
            margin: '0 0 8px 0',
            fontSize: '18px',
            fontWeight: '600',
            color: '#374151',
          }}>
            {isDragging ? '释放文件以上传' : '拖拽文件到此处'}
          </p>
          <p style={{
            margin: '0 0 24px 0',
            fontSize: '14px',
            color: '#6b7280',
          }}>
            或点击选择文件
          </p>
          <div style={{
            display: 'flex',
            gap: '8px',
            flexWrap: 'wrap',
            justifyContent: 'center',
          }}>
            {SUPPORTED_EXTENSIONS.map((ext) => (
              <span
                key={ext}
                style={{
                  padding: '4px 8px',
                  backgroundColor: '#e5e7eb',
                  borderRadius: '4px',
                  fontSize: '12px',
                  color: '#374151',
                }}
              >
                {ext}
              </span>
            ))}
          </div>
        </>
      )}

      {/* 样式 */}
      <style>{`
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}
