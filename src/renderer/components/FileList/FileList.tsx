/**
 * FileList 组件
 * 显示处理生成的文件列表，点击可打开
 */

import { useState } from 'react';

export interface GeneratedFile {
  path: string;
  name: string;
  timestamp: number;
}

interface FileListProps {
  files: GeneratedFile[];
  onOpenFile: (path: string) => void;
}

export function FileList({ files, onOpenFile }: FileListProps) {
  const [hoveredFile, setHoveredFile] = useState<string | null>(null);

  // 格式化时间
  const formatTime = (timestamp: number) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diff = now.getTime() - date.getTime();

    if (diff < 60000) return '刚刚';
    if (diff < 3600000) return `${Math.floor(diff / 60000)} 分钟前`;
    if (diff < 86400000) return `${Math.floor(diff / 3600000)} 小时前`;
    return date.toLocaleDateString();
  };

  // 获取文件图标
  const getFileIcon = (fileName: string) => {
    const ext = fileName.split('.').pop()?.toLowerCase();
    switch (ext) {
      case 'json': return '📋';
      case 'csv': return '📊';
      case 'html': return '🌐';
      case 'xlsx': return '📗';
      case 'txt': return '📄';
      case 'md': return '📝';
      default: return '📄';
    }
  };

  if (files.length === 0) {
    return (
      <div
        style={{
          padding: '16px',
          textAlign: 'center',
          color: '#9ca3af',
          fontSize: '12px',
          backgroundColor: '#f9fafb',
          borderRadius: '6px',
          border: '1px dashed #e5e7eb',
        }}
      >
        暂无生成的文件
      </div>
    );
  }

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '8px',
      }}
    >
      {/* 文件列表 */}
      {files.map((file) => (
        <button
          key={file.path}
          onClick={() => onOpenFile(file.path)}
          onMouseEnter={() => setHoveredFile(file.path)}
          onMouseLeave={() => setHoveredFile(null)}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            padding: '10px 12px',
            borderRadius: '6px',
            border: '1px solid #e5e7eb',
            backgroundColor: hoveredFile === file.path ? '#f3f4f6' : '#ffffff',
            cursor: 'pointer',
            transition: 'all 0.2s',
            textAlign: 'left',
            width: '100%',
          }}
        >
          {/* 文件图标 */}
          <span
            style={{
              fontSize: '18px',
              lineHeight: 1,
              flexShrink: 0,
            }}
          >
            {getFileIcon(file.name)}
          </span>

          {/* 文件信息 */}
          <div
            style={{
              flex: 1,
              minWidth: 0,
            }}
          >
            {/* 文件名 */}
            <div
              style={{
                fontSize: '12px',
                fontWeight: '500',
                color: '#1f2937',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              }}
            >
              {file.name}
            </div>

            {/* 时间 */}
            <div
              style={{
                fontSize: '10px',
                color: '#9ca3af',
                marginTop: '2px',
              }}
            >
              {formatTime(file.timestamp)}
            </div>
          </div>

          {/* 外部链接图标 */}
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke={hoveredFile === file.path ? '#3b82f6' : '#9ca3af'}
            strokeWidth="2"
            style={{
              flexShrink: 0,
              transition: 'all 0.2s',
            }}
          >
            <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
            <polyline points="15 3 21 3 21 9" />
            <line x1="10" y1="14" x2="21" y2="3" />
          </svg>
        </button>
      ))}
    </div>
  );
}
