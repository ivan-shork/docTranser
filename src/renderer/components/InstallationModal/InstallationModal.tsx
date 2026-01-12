/**
 * InstallationModal 组件
 * 用于显示依赖安装进度的弹窗
 */

import { useEffect, useState } from 'react';
import type { InstallProgress } from '../../../shared/types/ipc';

interface InstallationModalProps {
  isOpen: boolean;
  dependencyType: string;
  onComplete: () => void;
  onError: (error: string) => void;
}

export function InstallationModal({
  isOpen,
  dependencyType,
  onComplete,
  onError,
}: InstallationModalProps) {
  const [progress, setProgress] = useState<InstallProgress>({
    stage: 'downloading',
    percent: 0,
    message: '准备中...',
  });
  const [isInstalling, setIsInstalling] = useState(false);

  useEffect(() => {
    if (!isOpen || isInstalling) return;

    const startInstallation = async () => {
      setIsInstalling(true);

      try {
        // 监听安装进度
        const unsubscribe = window.electronAPI.onDependencyInstallProgress((progressData) => {
          setProgress(progressData);

          if (progressData.stage === 'complete') {
            unsubscribe();
            setIsInstalling(false);
            setTimeout(() => onComplete(), 500);
          } else if (progressData.stage === 'error') {
            unsubscribe();
            setIsInstalling(false);
            onError(progressData.error || '安装失败');
          }
        });

        // 开始安装
        await window.electronAPI.installDependency(dependencyType as any);
      } catch (error) {
        setIsInstalling(false);
        onError(error instanceof Error ? error.message : '安装失败');
      }
    };

    startInstallation();
  }, [isOpen, dependencyType, isInstalling, onComplete, onError]);

  if (!isOpen) return null;

  const getStageLabel = (stage: InstallProgress['stage']) => {
    switch (stage) {
      case 'downloading':
        return '下载中';
      case 'installing':
        return '安装中';
      case 'verifying':
        return '验证中';
      case 'complete':
        return '完成';
      case 'error':
        return '错误';
      default:
        return stage;
    }
  };

  const getProgressColor = (stage: InstallProgress['stage']) => {
    switch (stage) {
      case 'complete':
        return '#10b981';
      case 'error':
        return '#ef4444';
      default:
        return '#3b82f6';
    }
  };

  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: 'rgba(0, 0, 0, 0.5)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 1000,
    }}>
      <div style={{
        backgroundColor: 'white',
        borderRadius: '12px',
        padding: '32px',
        width: '400px',
        maxWidth: '90%',
        boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)',
      }}>
        {/* 标题 */}
        <h2 style={{
          margin: '0 0 24px 0',
          fontSize: '20px',
          fontWeight: '600',
          color: '#111827',
        }}>
          安装依赖
        </h2>

        {/* 依赖名称 */}
        <div style={{
          marginBottom: '20px',
          fontSize: '14px',
          color: '#6b7280',
        }}>
          正在安装: <strong>{dependencyType === 'claude-native' ? 'Claude CLI' : dependencyType}</strong>
        </div>

        {/* 进度条 */}
        <div style={{
          marginBottom: '16px',
        }}>
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            marginBottom: '8px',
            fontSize: '14px',
          }}>
            <span style={{ color: '#374151' }}>{getStageLabel(progress.stage)}</span>
            <span style={{ color: '#6b7280' }}>{progress.percent}%</span>
          </div>

          <div style={{
            height: '8px',
            backgroundColor: '#e5e7eb',
            borderRadius: '4px',
            overflow: 'hidden',
          }}>
            <div style={{
              height: '100%',
              width: `${progress.percent}%`,
              backgroundColor: getProgressColor(progress.stage),
              transition: 'width 0.3s ease, background-color 0.3s ease',
            }} />
          </div>
        </div>

        {/* 状态消息 */}
        <div style={{
          fontSize: '14px',
          color: '#6b7280',
          textAlign: 'center',
          minHeight: '20px',
        }}>
          {progress.message}
        </div>

        {/* 完成或错误时的按钮 */}
        {progress.stage === 'complete' && (
          <button
            onClick={() => onComplete()}
            style={{
              marginTop: '20px',
              width: '100%',
              padding: '10px',
              backgroundColor: '#3b82f6',
              color: 'white',
              border: 'none',
              borderRadius: '6px',
              fontSize: '14px',
              fontWeight: '500',
              cursor: 'pointer',
              transition: 'background-color 0.2s',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.backgroundColor = '#2563eb';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.backgroundColor = '#3b82f6';
            }}
          >
            继续
          </button>
        )}

        {progress.stage === 'error' && (
          <button
            onClick={() => onComplete()}
            style={{
              marginTop: '20px',
              width: '100%',
              padding: '10px',
              backgroundColor: '#ef4444',
              color: 'white',
              border: 'none',
              borderRadius: '6px',
              fontSize: '14px',
              fontWeight: '500',
              cursor: 'pointer',
              transition: 'background-color 0.2s',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.backgroundColor = '#dc2626';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.backgroundColor = '#ef4444';
            }}
          >
            关闭
          </button>
        )}
      </div>
    </div>
  );
}
