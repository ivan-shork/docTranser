import { useState } from 'react'
import { DependencyChecker } from './components/DependencyChecker/DependencyChecker'
import { FileUpload } from './components/FileUpload/FileUpload'
import { DocumentViewer } from './components/DocumentViewer/DocumentViewer'
import type { DocumentData } from '../shared/types/ipc'

function App() {
  const [isReady, setIsReady] = useState(false)
  const [documentData, setDocumentData] = useState<DocumentData | null>(null)
  const [error, setError] = useState<string | null>(null)

  const handleFileSelected = (data: DocumentData) => {
    setDocumentData(data)
    setError(null)
  }

  const handleError = (message: string) => {
    setError(message)
    setTimeout(() => setError(null), 5000)
  }

  const handleCloseViewer = () => {
    setDocumentData(null)
  }

  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      height: '100vh',
      fontFamily: 'system-ui, -apple-system, sans-serif',
      backgroundColor: '#f9fafb',
    }}>
      {!isReady ? (
        <DependencyChecker onReady={() => setIsReady(true)} />
      ) : (
        <>
          {/* 头部 */}
          <header style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '16px 24px',
            backgroundColor: 'white',
            borderBottom: '1px solid #e5e7eb',
          }}>
            <h1 style={{
              margin: 0,
              fontSize: '20px',
              fontWeight: '600',
              color: '#111827',
            }}>
              DocTranser
            </h1>
            <p style={{
              margin: 0,
              fontSize: '14px',
              color: '#10b981',
            }}>
              ✓ Claude CLI 已就绪
            </p>
          </header>

          {/* 主内容 */}
          <main style={{
            flex: 1,
            padding: '24px',
            overflow: 'auto',
          }}>
            {documentData ? (
              <DocumentViewer
                documentData={documentData}
                onClose={handleCloseViewer}
              />
            ) : (
              <div style={{
                maxWidth: '800px',
                margin: '0 auto',
              }}>
                {/* 欢迎信息 */}
                <div style={{
                  marginBottom: '32px',
                  textAlign: 'center',
                }}>
                  <h2 style={{
                    margin: '0 0 12px 0',
                    fontSize: '28px',
                    fontWeight: '600',
                    color: '#111827',
                  }}>
                    欢迎使用 DocTranser
                  </h2>
                  <p style={{
                    margin: 0,
                    fontSize: '16px',
                    color: '#6b7280',
                  }}>
                    AI 驱动的文档处理工具
                  </p>
                </div>

                {/* 文件上传区域 */}
                <FileUpload
                  onFileSelected={handleFileSelected}
                  onError={handleError}
                />
              </div>
            )}
          </main>

          {/* 错误提示 */}
          {error && (
            <div style={{
              position: 'fixed',
              bottom: '24px',
              right: '24px',
              padding: '16px 20px',
              backgroundColor: '#fee2e2',
              border: '1px solid #fecaca',
              borderRadius: '8px',
              boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)',
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
              animation: 'slideIn 0.3s ease',
            }}>
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#ef4444"
                strokeWidth="2"
              >
                <circle cx="12" cy="12" r="10" />
                <line x1="12" y1="8" x2="12" y2="12" />
                <line x1="12" y1="16" x2="12.01" y2="16" />
              </svg>
              <span style={{
                fontSize: '14px',
                color: '#991b1b',
              }}>
                {error}
              </span>
            </div>
          )}

          {/* 动画样式 */}
          <style>{`
            @keyframes slideIn {
              from {
                transform: translateY(100%);
                opacity: 0;
              }
              to {
                transform: translateY(0);
                opacity: 1;
              }
            }
          `}</style>
        </>
      )}
    </div>
  )
}

export default App
