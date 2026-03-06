/**
 * DialogManager
 * 統一管理所有對話框的顯示與邏輯，掛載在 App.tsx 頂層。
 */
import { useCallback, useEffect, useRef, useState } from 'react'
import { useEditorStore } from '../../store/editorStore'
import { useSceneStore } from '../../store/sceneStore'
import { useChatStore } from '../../store/chatStore'
import { buildEUAFile, downloadEUAFile } from '../../services/euaFileService'
import { exportSceneAsGLB } from '../../services/glbExporter'

import SceneNameDialog from './SceneNameDialog'
import UnsavedChangesDialog from './UnsavedChangesDialog'
import ClearSceneDialog from './ClearSceneDialog'
import AboutDialog from './AboutDialog'
import ExportDialog from './ExportDialog'

export default function DialogManager() {
  const { dialog, closeDialog, sceneName, setSceneName, markSaved } = useEditorStore()
  const { objects, light, clearScene } = useSceneStore()
  const { messages, clearMessages } = useChatStore()

  /** 回到記錄 createdAt，讓每次存檔時正確維持 createdAt 不變 */
  const createdAtRef = useRef<string>(new Date().toISOString())

  /** GLB 匯出中旗標與錯誤訊息 */
  const [isExporting, setIsExporting] = useState(false)
  const [exportError, setExportError] = useState<string | null>(null)

  // 每次匯出 Dialog 開啟時重置錯誤狀態
  useEffect(() => {
    if (dialog.type === 'export') {
      setExportError(null)
      setIsExporting(false)
    }
  }, [dialog.type])

  // ─── 儲存邏輯 ───────────────────────────────────────────────────────────────

  const doSave = useCallback((name: string) => {
    const file = buildEUAFile({
      sceneName: name,
      objects,
      light,
      messages,
      createdAt: createdAtRef.current,
    })
    downloadEUAFile(file)
    setSceneName(name)
    markSaved()
    closeDialog()
  }, [objects, light, messages, setSceneName, markSaved, closeDialog])

  // ─── 渲染各 Dialog ───────────────────────────────────────────────────────────

  return (
    <>
      {/* 新增場景 */}
      <SceneNameDialog
        open={dialog.type === 'new-scene'}
        title="新增場景"
        defaultName=""
        confirmLabel="建立"
        onConfirm={(name) => {
          clearScene()
          if (dialog.pendingAction) {
            // clearMessages 選項
          }
          createdAtRef.current = new Date().toISOString()
          setSceneName(name)
          markSaved()
          closeDialog()
        }}
        onCancel={closeDialog}
      />

      {/* 首次儲存 */}
      <SceneNameDialog
        open={dialog.type === 'save-scene'}
        title="儲存場景"
        defaultName={sceneName || ''}
        confirmLabel="儲存"
        onConfirm={doSave}
        onCancel={closeDialog}
      />

      {/* 另存新檔 */}
      <SceneNameDialog
        open={dialog.type === 'save-as'}
        title="另存新檔"
        defaultName={sceneName || ''}
        confirmLabel="另存"
        onConfirm={doSave}
        onCancel={closeDialog}
      />

      {/* 匯出 GLB */}
      <ExportDialog
        open={dialog.type === 'export'}
        defaultName={sceneName || 'scene'}
        isExporting={isExporting}
        exportError={exportError}
        onConfirm={async (filename) => {
          setExportError(null)
          setIsExporting(true)
          try {
            await exportSceneAsGLB(filename)
            closeDialog()
          } catch (err) {
            setExportError(err instanceof Error ? err.message : '匯出失敗，請稍後再試。')
          } finally {
            setIsExporting(false)
          }
        }}
        onCancel={() => {
          if (!isExporting) {
            setExportError(null)
            closeDialog()
          }
        }}
      />

      {/* 未儲存變更 */}
      <UnsavedChangesDialog
        open={dialog.type === 'unsaved-changes'}
        sceneName={sceneName}
        onSave={() => {
          if (!sceneName) {
            useEditorStore.getState().openDialog('save-scene', dialog.pendingAction)
          } else {
            const file = buildEUAFile({ sceneName, objects, light, messages, createdAt: createdAtRef.current })
            downloadEUAFile(file)
            markSaved()
            dialog.pendingAction?.()
            closeDialog()
          }
        }}
        onDiscard={() => {
          dialog.pendingAction?.()
          closeDialog()
        }}
        onCancel={closeDialog}
      />

      {/* 清空場景 */}
      <ClearSceneDialog
        open={dialog.type === 'clear-scene'}
        onConfirmClearChat={() => {
          clearScene()
          clearMessages()
          closeDialog()
        }}
        onConfirmKeepChat={() => {
          clearScene()
          closeDialog()
        }}
        onCancel={closeDialog}
      />

      {/* 關於 */}
      <AboutDialog open={dialog.type === 'about'} onClose={closeDialog} />
    </>
  )
}
