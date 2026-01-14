import { useState } from 'react'
import { FileUpload } from './components/FileUpload/FileUpload'
import { DocumentViewer } from './components/DocumentViewer/DocumentViewer'
import { ChatWindow } from './components/ChatWindow/ChatWindow'
import { FeatureSelector } from './components/FeatureSelector/FeatureSelector'
import { FileList, type GeneratedFile } from './components/FileList/FileList'
import type { DocumentData } from '../shared/types/ipc'

type ToastMessage = {
  type: 'success' | 'error';
  message: string;
}

function App() {
  const [documentData, setDocumentData] = useState<DocumentData | null>(null)
  const [currentView, setCurrentView] = useState<'upload' | 'preview'>('upload')
  const [error, setError] = useState<string | null>(null)
  const [documentContext, setDocumentContext] = useState<string>('')
  const [toast, setToast] = useState<ToastMessage | null>(null)
  const [executingCommand, setExecutingCommand] = useState(false)
  const [generatedFiles, setGeneratedFiles] = useState<GeneratedFile[]>([])

  const handleFileSelected = (data: DocumentData) => {
    setDocumentData(data)
    setError(null)
    setCurrentView('preview')

    // 生成文档上下文
    let context = `文档类型: ${data.type}\n`
    context += `文件名: ${data.fileInfo.name}\n`

    if (data.type === 'excel' && data.rows) {
      context += `行数: ${data.rows.length}\n`
      if (data.sheets && data.sheets.length > 0) {
        context += `工作表: ${data.sheets.join(', ')}\n`
      }
    } else if (data.type === 'word' && data.content) {
      context += `内容长度: ${data.content.length} 字符\n`
      context += `内容预览:\n${data.content.slice(0, 1000)}...\n`
    }

    if (data.metadata) {
      context += `\n元数据:\n${JSON.stringify(data.metadata, null, 2)}\n`
    }

    setDocumentContext(context)
  }

  const handleError = (message: string) => {
    setError(message)
    setTimeout(() => setError(null), 5000)
  }

  const handleCloseViewer = () => {
    setDocumentData(null)
    setDocumentContext('')
    setCurrentView('upload')
  }

  const handleSendMessage = (message: string) => {
    // 可以在这里记录消息或执行其他操作
    console.log('Message sent:', message)
  }

  const handleOpenFile = async (filePath: string) => {
    try {
      await window.electronAPI.openFileExternal(filePath)
    } catch (err) {
      setToast({
        type: 'error',
        message: err instanceof Error ? err.message : '无法打开文件',
      })
      setTimeout(() => setToast(null), 5000)
    }
  }

  const handleExecuteCommand = async (command: { action: string; params?: Record<string, unknown> }) => {
    if (!documentData || executingCommand) return

    setExecutingCommand(true)
    try {
      console.log('Executing command:', command)
      const result = await window.electronAPI.executeCommand(
        documentData.fileInfo.path,
        command
      )
      console.log('Command result:', result)

      if (result.success) {
        setToast({
          type: 'success',
          message: result.message || '命令执行成功',
        })

        // 如果有输出文件，添加到文件列表
        console.log('result.data:', result.data)
        if (result.data && typeof result.data === 'object' && 'outputPath' in result.data) {
          const outputPath = (result.data as { outputPath: string }).outputPath
          console.log('outputPath:', outputPath)
          // 从路径中提取文件名
          const fileName = outputPath.split(/[\\/]/).pop() || outputPath
          setGeneratedFiles(prev => [
            {
              path: outputPath,
              name: fileName,
              timestamp: Date.now(),
            },
            ...prev,
          ])
        } else {
          console.log('No outputPath in result.data')
        }

        // 刷新文档预览
        const preview = await window.electronAPI.getDocumentPreview(documentData.fileInfo.path)
        setDocumentData(preview)
      } else {
        setToast({
          type: 'error',
          message: result.error || '命令执行失败',
        })
      }
    } catch (err) {
      console.error('Command execution error:', err)
      setToast({
        type: 'error',
        message: err instanceof Error ? err.message : '未知错误',
      })
    } finally {
      setExecutingCommand(false)
      setTimeout(() => setToast(null), 5000)
    }
  }

  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      height: '100vh',
      fontFamily: 'system-ui, -apple-system, sans-serif',
      backgroundColor: '#f9fafb',
    }}>
      {/* 头部 */}
      <header style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '12px 16px',
        backgroundColor: 'white',
        borderBottom: '1px solid #e5e7eb',
        height: '48px',
      }}>
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '16px',
        }}>
          <h1 style={{
            margin: 0,
            fontSize: '16px',
            fontWeight: '600',
            color: '#111827',
          }}>
            DocTranser
          </h1>
          {documentData && (
            <button
              onClick={() => setCurrentView('preview')}
              style={{
                padding: '4px 10px',
                borderRadius: '4px',
                border: '1px solid #e5e7eb',
                backgroundColor: currentView === 'preview' ? '#eff6ff' : 'white',
                color: currentView === 'preview' ? '#3b82f6' : '#6b7280',
                fontSize: '12px',
                fontWeight: '500',
                cursor: 'pointer',
                transition: 'all 0.2s',
              }}
            >
              预览
            </button>
          )}
        </div>
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
        }}>
          {executingCommand && (
            <span style={{
              fontSize: '12px',
              color: '#3b82f6',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
            }}>
              <span style={{
                width: '12px',
                height: '12px',
                border: '2px solid #3b82f6',
                borderTopColor: 'transparent',
                borderRadius: '50%',
                animation: 'spin 1s linear infinite',
              }} />
              执行中...
            </span>
          )}
          {documentData && (
            <span style={{
              fontSize: '12px',
              color: '#6b7280',
            }}>
              {documentData.fileInfo.name}
            </span>
          )}
        </div>
      </header>

      {/* 主内容 */}
      <main style={{
        flex: 1,
        overflow: 'hidden',
        display: 'flex',
      }}>
        {currentView === 'upload' && !documentData && (
          <div style={{
            flex: 1,
            padding: '24px',
            overflow: 'auto',
          }}>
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
          </div>
        )}

        {currentView === 'preview' && documentData && (
          <div style={{
            flex: 1,
            padding: '24px',
            overflow: 'auto',
          }}>
            <DocumentViewer
              documentData={documentData}
              onClose={handleCloseViewer}
            />
          </div>
        )}

        {/* 左右布局：功能选择 + AI 对话 */}
        {documentData && currentView !== 'upload' && (
          <>
            {/* 左侧：功能选择 + 文件列表 */}
            <div style={{
              width: '480px',
              borderRight: '1px solid #e5e7eb',
              backgroundColor: '#ffffff',
              display: 'flex',
              flexDirection: 'column',
            }}>
              {/* 功能选择区 */}
              <div style={{ padding: '16px', borderBottom: '1px solid #e5e7eb' }}>
                <FeatureSelector
                  documentType={documentData.type}
                  documentPath={documentData.fileInfo.path}
                  disabled={executingCommand}
                  onExecuteCommand={handleExecuteCommand}
                />
              </div>

              {/* 生成的文件列表 */}
              <div style={{
                flex: 1,
                overflowY: 'auto',
                padding: '16px',
              }}>
                <div style={{
                  fontSize: '13px',
                  fontWeight: '600',
                  color: '#1f2937',
                  marginBottom: '12px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                }}>
                  <span>📁</span>
                  生成的文件
                  {generatedFiles.length > 0 && (
                    <span style={{
                      fontSize: '11px',
                      fontWeight: '500',
                      color: '#6b7280',
                      backgroundColor: '#f3f4f6',
                      padding: '2px 6px',
                      borderRadius: '10px',
                    }}>
                      {generatedFiles.length}
                    </span>
                  )}
                </div>
                <FileList
                  files={generatedFiles}
                  onOpenFile={handleOpenFile}
                />
              </div>
            </div>

            {/* 右侧：AI 对话 */}
            <div style={{
              flex: 1,
              display: 'flex',
              flexDirection: 'column',
            }}>
              <ChatWindow
                documentContext={documentContext}
                workspacePath=""
                onSendMessage={handleSendMessage}
              />
            </div>
          </>
        )}
      </main>

      {/* Toast 提示 */}
      {(error || toast) && (
        <div style={{
          position: 'fixed',
          bottom: '24px',
          right: '24px',
          padding: '12px 16px',
          backgroundColor: toast?.type === 'success' ? '#d1fae5' : '#fee2e2',
          border: `1px solid ${toast?.type === 'success' ? '#a7f3d0' : '#fecaca'}`,
          borderRadius: '6px',
          boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)',
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
          animation: 'slideIn 0.3s ease',
          maxWidth: '400px',
        }}>
          {toast?.type === 'success' ? (
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="#059669"
              strokeWidth="2"
            >
              <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
              <polyline points="22 4 12 14.01 9 11.01" />
            </svg>
          ) : (
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="#ef4444"
              strokeWidth="2"
            >
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="8" x2="12" y2="12" />
              <line x1="12" y1="16" x2="12.01" y2="16" />
            </svg>
          )}
          <span style={{
            fontSize: '13px',
            color: toast?.type === 'success' ? '#065f46' : '#991b1b',
          }}>
            {toast?.message || error}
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
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  )
}

export default App
