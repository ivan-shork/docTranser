/**
 * DependencyChecker 组件
 * 负责检查依赖状态并在需要时显示安装弹窗
 */

import { useEffect, useState } from 'react';
import type { AllDependenciesStatus } from '../../../shared/types/ipc';
import { InstallationModal } from '../InstallationModal/InstallationModal';

interface DependencyCheckerProps {
  onReady: () => void;
}

export function DependencyChecker({ onReady }: DependencyCheckerProps) {
  const [dependencies, setDependencies] = useState<AllDependenciesStatus | null>(null);
  const [isChecking, setIsChecking] = useState(true);
  const [showInstallModal, setShowInstallModal] = useState(false);
  const [installError, setInstallError] = useState<string | null>(null);

  useEffect(() => {
    checkDependencies();
  }, []);

  const checkDependencies = async () => {
    setIsChecking(true);
    try {
      const response = await window.electronAPI.checkDependencies();
      if (response.status === 'error') {
        throw new Error(response.error || '检查依赖失败');
      }

      if (!response.data) {
        throw new Error('未收到依赖状态数据');
      }

      setDependencies(response.data);

      if (response.data.canProceed) {
        // 所有依赖都已安装，可以继续
        setIsChecking(false);
        setTimeout(() => onReady(), 500);
      } else {
        // 需要安装依赖
        setIsChecking(false);
        if (!response.data.claude.installed) {
          setShowInstallModal(true);
        }
      }
    } catch (error) {
      console.error('Failed to check dependencies:', error);
      setIsChecking(false);
      setInstallError(error instanceof Error ? error.message : '检查依赖失败');
    }
  };

  const handleInstallComplete = () => {
    setShowInstallModal(false);
    setInstallError(null);
    // 重新检查依赖
    checkDependencies();
  };

  const handleInstallError = (error: string) => {
    setInstallError(error);
  };

  // 检查中状态
  if (isChecking) {
    return (
      <div style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        height: '100vh',
        fontFamily: 'system-ui, -apple-system, sans-serif',
      }}>
        <div style={{
          width: '48px',
          height: '48px',
          border: '4px solid #e5e7eb',
          borderTopColor: '#3b82f6',
          borderRadius: '50%',
          animation: 'spin 1s linear infinite',
        }} />
        <p style={{
          marginTop: '16px',
          fontSize: '16px',
          color: '#6b7280',
        }}>
          检查依赖中...
        </p>
        <style>{`
          @keyframes spin {
            to { transform: rotate(360deg); }
          }
        `}</style>
      </div>
    );
  }

  // 错误状态
  if (installError) {
    return (
      <div style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        height: '100vh',
        fontFamily: 'system-ui, -apple-system, sans-serif',
        padding: '20px',
        textAlign: 'center',
      }}>
        <div style={{
          width: '64px',
          height: '64px',
          borderRadius: '50%',
          backgroundColor: '#fee2e2',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          marginBottom: '20px',
        }}>
          <svg
            width="32"
            height="32"
            viewBox="0 0 24 24"
            fill="none"
            stroke="#ef4444"
            strokeWidth="2"
          >
            <path d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        </div>
        <h2 style={{
          margin: '0 0 12px 0',
          fontSize: '24px',
          fontWeight: '600',
          color: '#111827',
        }}>
          依赖检查失败
        </h2>
        <p style={{
          margin: '0 0 24px 0',
          fontSize: '16px',
          color: '#6b7280',
          maxWidth: '400px',
        }}>
          {installError}
        </p>
        <button
          onClick={() => window.location.reload()}
          style={{
            padding: '12px 24px',
            backgroundColor: '#3b82f6',
            color: 'white',
            border: 'none',
            borderRadius: '8px',
            fontSize: '16px',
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
          重试
        </button>
      </div>
    );
  }

  // 显示依赖信息（调试用）
  if (dependencies && dependencies.canProceed) {
    return null; // 让父组件渲染主界面
  }

  return (
    <>
      <div style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        height: '100vh',
        fontFamily: 'system-ui, -apple-system, sans-serif',
        padding: '20px',
        textAlign: 'center',
      }}>
        <h2 style={{
          margin: '0 0 16px 0',
          fontSize: '24px',
          fontWeight: '600',
          color: '#111827',
        }}>
          欢迎使用 DocTranser
        </h2>
        <p style={{
          margin: '0 0 32px 0',
          fontSize: '16px',
          color: '#6b7280',
          maxWidth: '500px',
        }}>
          DocTranser 需要 Claude CLI 才能运行。点击下方按钮开始安装。
        </p>

        {/* 依赖状态 */}
        {dependencies && (
          <div style={{
            marginBottom: '32px',
            padding: '20px',
            backgroundColor: '#f9fafb',
            borderRadius: '8px',
            border: '1px solid #e5e7eb',
          }}>
            <h3 style={{
              margin: '0 0 16px 0',
              fontSize: '16px',
              fontWeight: '600',
              color: '#374151',
            }}>
              依赖状态
            </h3>
            <div style={{ textAlign: 'left', fontSize: '14px' }}>
              <div style={{ marginBottom: '8px' }}>
                <span style={{ color: '#6b7280' }}>Node.js:</span>{' '}
                <span style={{
                  color: dependencies.nodejs.installed ? '#10b981' : '#ef4444',
                  fontWeight: '500',
                }}>
                  {dependencies.nodejs.installed ? '已安装' : '未安装'}
                </span>
                {dependencies.nodejs.version && (
                  <span style={{ color: '#9ca3af', marginLeft: '8px' }}>
                    ({dependencies.nodejs.version})
                  </span>
                )}
              </div>
              <div>
                <span style={{ color: '#6b7280' }}>Claude CLI:</span>{' '}
                <span style={{
                  color: dependencies.claude.installed ? '#10b981' : '#ef4444',
                  fontWeight: '500',
                }}>
                  {dependencies.claude.installed ? '已安装' : '未安装'}
                </span>
                {dependencies.claude.version && (
                  <span style={{ color: '#9ca3af', marginLeft: '8px' }}>
                    ({dependencies.claude.version})
                  </span>
                )}
              </div>
            </div>
          </div>
        )}

        <button
          onClick={() => setShowInstallModal(true)}
          disabled={dependencies?.claude.installed}
          style={{
            padding: '14px 32px',
            backgroundColor: dependencies?.claude.installed ? '#d1d5db' : '#3b82f6',
            color: 'white',
            border: 'none',
            borderRadius: '8px',
            fontSize: '16px',
            fontWeight: '500',
            cursor: dependencies?.claude.installed ? 'not-allowed' : 'pointer',
            transition: 'background-color 0.2s',
          }}
          onMouseEnter={(e) => {
            if (!dependencies?.claude.installed) {
              e.currentTarget.style.backgroundColor = '#2563eb';
            }
          }}
          onMouseLeave={(e) => {
            if (!dependencies?.claude.installed) {
              e.currentTarget.style.backgroundColor = '#3b82f6';
            }
          }}
        >
          {dependencies?.claude.installed ? 'Claude CLI 已安装' : '安装 Claude CLI'}
        </button>
      </div>

      {/* 安装弹窗 */}
      <InstallationModal
        isOpen={showInstallModal}
        dependencyType="claude-native"
        onComplete={handleInstallComplete}
        onError={handleInstallError}
      />
    </>
  );
}
