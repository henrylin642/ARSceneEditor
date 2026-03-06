/**
 * MenuBar
 * 頂部選單列：檔案 / 編輯 / 物件 / 檢視 / 說明
 */
import { useState, useEffect, useCallback } from 'react'
import AppBar from '@mui/material/AppBar'
import MuiToolbar from '@mui/material/Toolbar'
import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import MenuDropdown from './MenuDropdown'
import type { MenuEntry } from './MenuDropdown'
import { useEditorStore } from '../../store/editorStore'
import { useSceneStore } from '../../store/sceneStore'
import { openEUAFilePicker, buildEUAFile, downloadEUAFile } from '../../services/euaFileService'
import { useChatStore } from '../../store/chatStore'
import { downloadRequirementsJSON, getPendingRequirements } from '../../services/userRequestService'
// [實驗性] USD 匯出 — 移除時請一併刪除此 import 與下方 handleUsdExport
import { exportSceneAsUSDA } from '../../experimental/usd-export/usdExporter'

export default function MenuBar() {
  const [openMenu, setOpenMenu] = useState<string | null>(null)

  const {
    isDirty, sceneName, openDialog,
    toggleHierarchy, toggleProperties, toggleChat,
    showHierarchy, showProperties, showChat,
    recentFiles, loadRecentFiles, markSaved, setSceneName,
  } = useEditorStore()

  const {
    undo, redo, past, future,
    addObject, selectedId, removeObject,
  } = useSceneStore()

  const { messages } = useChatStore()
  const objects = useSceneStore((s) => s.objects)
  const light = useSceneStore((s) => s.light)

  // 載入最近開啟紀錄
  useEffect(() => { loadRecentFiles() }, [loadRecentFiles])

  const close = useCallback(() => setOpenMenu(null), [])
  const toggle = (name: string) => setOpenMenu((p) => (p === name ? null : name))

  // ─── 安全操作（若有未儲存，先詢問）────────────────────────────────────────

  const safeAction = useCallback((action: () => void) => {
    if (isDirty) {
      openDialog('unsaved-changes', action)
    } else {
      action()
    }
  }, [isDirty, openDialog])

  // ─── 開啟檔案 ────────────────────────────────────────────────────────────────

  const handleOpen = useCallback(() => {
    const exec = async () => {
      const result = await openEUAFilePicker()
      if (!result) return
      const { file } = result
      const sceneStore = useSceneStore.getState()
      sceneStore.clearScene()
      sceneStore.setObjects(file.scene.objects)
      sceneStore.setLight(file.scene.light)
      const chat = useChatStore.getState()
      chat.clearMessages()
      file.conversation.forEach((m) => {
        chat.addMessage(m.role === 'model' ? 'assistant' : 'user', m.content)
      })
      setSceneName(file.meta.sceneName)
      markSaved()
    }
    safeAction(exec)
  }, [safeAction, setSceneName, markSaved])

  // ─── 儲存 ────────────────────────────────────────────────────────────────────

  const handleSave = useCallback(() => {
    if (!sceneName) {
      openDialog('save-scene')
    } else {
      const file = buildEUAFile({ sceneName, objects, light, messages })
      downloadEUAFile(file)
      markSaved()
    }
  }, [sceneName, objects, light, messages, openDialog, markSaved])

  // ─── [實驗性] USD 匯出 ─────────────────────────────────────────────────────
  // 移除時刪除此 callback 及 fileMenu 中對應的選單項目
  const handleUsdExport = useCallback(() => {
    exportSceneAsUSDA(objects, light, sceneName || '未命名場景')
      .catch((err) => alert(err instanceof Error ? err.message : String(err)))
  }, [objects, light, sceneName])

  // ─── 鍵盤快捷鍵 ──────────────────────────────────────────────────────────────

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return
      const ctrl = e.ctrlKey || e.metaKey
      if (ctrl && !e.shiftKey && e.key === 'n') { e.preventDefault(); safeAction(() => openDialog('new-scene')) }
      if (ctrl && !e.shiftKey && e.key === 'o') { e.preventDefault(); handleOpen() }
      if (ctrl && !e.shiftKey && e.key === 's') { e.preventDefault(); handleSave() }
      if (ctrl && e.shiftKey && e.key === 'S') { e.preventDefault(); openDialog('save-as') }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [safeAction, openDialog, handleOpen, handleSave])

  // ─── 選單定義 ─────────────────────────────────────────────────────────────────

  const fileMenu: MenuEntry[] = [
    {
      type: 'item', icon: '📄', label: '新增場景', shortcut: 'Ctrl+N',
      onClick: () => safeAction(() => openDialog('new-scene')),
    },
    {
      type: 'item', icon: '📂', label: '開啟場景', shortcut: 'Ctrl+O',
      onClick: handleOpen,
    },
    {
      type: 'submenu', icon: '🕘', label: '最近開啟',
      disabled: recentFiles.length === 0,
      children: recentFiles.length > 0
        ? [
            ...recentFiles.map((rf) => ({
              type: 'item' as const,
              label: rf.name,
              onClick: () => {
                // File System Access API：handle 已失效，提示重新開啟
                alert(`請直接使用「開啟場景」選取「${rf.name}.eua」檔案。\n（瀏覽器安全限制：無法自動重開已記錄的檔案）`)
              },
            })),
            { type: 'separator' as const },
            {
              type: 'item' as const, label: '清除記錄',
              onClick: () => useEditorStore.getState().clearRecentFiles(),
            },
          ]
        : [{ type: 'item' as const, label: '（無記錄）', disabled: true, onClick: () => {} }],
    },
    { type: 'separator' },
    {
      type: 'item', icon: '💾', label: '儲存', shortcut: 'Ctrl+S',
      onClick: handleSave,
    },
    {
      type: 'item', icon: '💾', label: '另存新檔', shortcut: 'Ctrl+Shift+S',
      onClick: () => openDialog('save-as'),
    },
    { type: 'separator' },
    // ── [實驗性] USD 匯出 — 移除時刪除以下 item 與下方 separator ──
    {
      type: 'item', icon: '📐', label: '匯出 USD 場景（實驗）',
      onClick: handleUsdExport,
    },
    // ── 實驗性區塊結束 ──
    { type: 'separator' },
    {
      // TODO [技術債 TD-001]: 匯出 AR 場景（GLB）功能因多項問題暫時隱藏，詳見 docs/technical-debt.md
      type: 'item', icon: '📋', label: '匯出用戶需求 JSON',
      onClick: () => {
        const pending = getPendingRequirements()
        if (pending.length === 0) {
          alert('目前沒有任何待處理的用戶需求記錄。')
          return
        }
        downloadRequirementsJSON()
      },
    },
  ]

  const editMenu: MenuEntry[] = [
    {
      type: 'item', icon: '↩', label: '復原', shortcut: 'Ctrl+Z',
      disabled: past.length === 0,
      onClick: undo,
    },
    {
      type: 'item', icon: '↪', label: '重做', shortcut: 'Ctrl+Y',
      disabled: future.length === 0,
      onClick: redo,
    },
    { type: 'separator' },
    {
      type: 'item', icon: '🗑', label: '刪除選取物件', shortcut: 'Del',
      disabled: !selectedId,
      danger: true,
      onClick: () => { if (selectedId) removeObject(selectedId) },
    },
    {
      type: 'item', icon: '⊘', label: '清空場景',
      danger: true,
      onClick: () => openDialog('clear-scene'),
    },
  ]

  const objectMenu: MenuEntry[] = [
    { type: 'item', icon: '☐', label: '新增方塊',    onClick: () => addObject({ geometry: 'box' }) },
    { type: 'item', icon: '○', label: '新增球體',    onClick: () => addObject({ geometry: 'sphere' }) },
    { type: 'item', icon: '⌇', label: '新增圓柱',    onClick: () => addObject({ geometry: 'cylinder' }) },
    { type: 'item', icon: '▬', label: '新增平面',    onClick: () => addObject({ geometry: 'plane' }) },
    { type: 'separator' },
    {
      type: 'item', icon: '🗃', label: '從素材庫載入…',
      onClick: () => alert('Asset Browser 即將推出！'),
    },
    { type: 'separator' },
    {
      type: 'item', icon: '📦', label: '群組物件（未來）',
      disabled: true,
      onClick: () => {},
    },
  ]

  const viewMenu: MenuEntry[] = [
    {
      type: 'item', icon: '🔄', label: '重置視角',
      onClick: () => {
        // 透過自訂事件通知 Viewport 重置相機
        window.dispatchEvent(new CustomEvent('eua:reset-camera'))
      },
    },
    { type: 'separator' },
    {
      type: 'item',
      icon: showHierarchy ? '✓' : '',
      label: '顯示 Hierarchy',
      onClick: toggleHierarchy,
    },
    {
      type: 'item',
      icon: showProperties ? '✓' : '',
      label: '顯示 Properties',
      onClick: toggleProperties,
    },
    {
      type: 'item',
      icon: showChat ? '✓' : '',
      label: '顯示 AI 對話面板',
      onClick: toggleChat,
    },
  ]

  const helpMenu: MenuEntry[] = [
    {
      type: 'item', icon: '⌨', label: '快捷鍵說明',
      onClick: () => window.open('https://github.com', '_blank'),
    },
    {
      type: 'item', icon: '📖', label: '使用教學',
      onClick: () => window.open('https://github.com', '_blank'),
    },
    { type: 'separator' },
    {
      type: 'item', icon: 'ℹ', label: '關於 EasyUse AR Editor',
      onClick: () => openDialog('about'),
    },
  ]

  // ─── 場景標題（含未儲存指示）──────────────────────────────────────────────────

  const displayName = sceneName || '未命名場景'

  return (
    <AppBar position="static" sx={{ zIndex: 1200 }}>
      <MuiToolbar disableGutters sx={{ px: 1, gap: 0.25, minHeight: '32px !important' }}>
        {/* Logo 文字 */}
        <Typography
          variant="caption"
          sx={{
            fontWeight: 800,
            fontSize: '0.7rem',
            mr: 1,
            background: 'linear-gradient(90deg, #f59e0b, #a78bfa)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            whiteSpace: 'nowrap',
            userSelect: 'none',
          }}
        >
          EasyUse AR
        </Typography>

        {/* 選單按鈕群 */}
        {[
          { name: 'file', label: '檔案', entries: fileMenu },
          { name: 'edit', label: '編輯', entries: editMenu },
          { name: 'object', label: '物件', entries: objectMenu },
          { name: 'view', label: '檢視', entries: viewMenu },
          { name: 'help', label: '說明', entries: helpMenu },
        ].map(({ name, label, entries }) => (
          <MenuDropdown
            key={name}
            label={label}
            entries={entries}
            open={openMenu === name}
            onToggle={() => toggle(name)}
            onClose={close}
          />
        ))}

        {/* 場景名稱 + dirty 指示 */}
        <Box sx={{ ml: 'auto', display: 'flex', alignItems: 'center', gap: 0.75, pr: 1 }}>
          <Typography variant="caption" sx={{ color: 'text.secondary', fontSize: '0.7rem' }}>
            {displayName}
          </Typography>
          {isDirty && (
            <Box
              sx={{
                width: 6, height: 6, borderRadius: '50%',
                bgcolor: 'secondary.main',
                flexShrink: 0,
              }}
            />
          )}
        </Box>
      </MuiToolbar>
    </AppBar>
  )
}
