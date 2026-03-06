import { useEffect, useRef, useState, useCallback } from 'react'
import Box from '@mui/material/Box'
import IconButton from '@mui/material/IconButton'
import Tooltip from '@mui/material/Tooltip'
import Chip from '@mui/material/Chip'
import Viewport from './components/editor/Viewport'
import Toolbar from './components/panels/Toolbar'
import SceneTree from './components/panels/SceneTree'
import PropertiesPanel from './components/panels/PropertiesPanel'
import ChatPanel from './components/chatbot/ChatPanel'
import MenuBar from './components/menubar/MenuBar'
import DialogManager from './components/dialogs/DialogManager'
import ARPreview from './components/ar/ARPreview'
import { useEditorStore } from './store/editorStore'
import { useSceneStore } from './store/sceneStore'
import { useChatStore } from './store/chatStore'
import { autoSaveToLocalStorage, buildEUAFile } from './services/euaFileService'


// ─── AutoSave：每 3 分鐘自動儲存到 localStorage ──────────────────────────────
function AutoSave() {
  const { setAutoSaveStatus } = useEditorStore()
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)

  useEffect(() => {
    intervalRef.current = setInterval(() => {
      const { sceneName: name, isDirty: dirty } = useEditorStore.getState()
      if (!dirty || !name) return
      const { objects, light } = useSceneStore.getState()
      const { messages } = useChatStore.getState()
      try {
        setAutoSaveStatus('saving')
        const file = buildEUAFile({ sceneName: name, objects, light, messages })
        autoSaveToLocalStorage(file)
        setAutoSaveStatus('saved', new Date().toISOString())
        // 3 秒後回到 idle
        setTimeout(() => useEditorStore.getState().setAutoSaveStatus('idle'), 3000)
      } catch {
        setAutoSaveStatus('error')
      }
    }, 3 * 60 * 1000) // 3 分鐘

    return () => { if (intervalRef.current) clearInterval(intervalRef.current) }
  }, [setAutoSaveStatus])

  return null
}

// ─── AutoSaveStatusBadge：右下角自動儲存狀態提示 ─────────────────────────────
function AutoSaveStatusBadge() {
  const { autoSaveStatus, autoSaveTime } = useEditorStore()
  if (autoSaveStatus === 'idle') return null

  const text =
    autoSaveStatus === 'saving' ? '⟳ 自動儲存中…' :
    autoSaveStatus === 'saved'  ? `✓ 已自動儲存 ${autoSaveTime ? new Date(autoSaveTime).toLocaleTimeString('zh-TW', { hour: '2-digit', minute: '2-digit' }) : ''}` :
    '⚠ 自動儲存失敗'

  const color: 'default' | 'success' | 'error' =
    autoSaveStatus === 'saving' ? 'default' :
    autoSaveStatus === 'saved'  ? 'success' :
    'error'

  return (
    <Box sx={{ position: 'absolute', bottom: 12, right: 12, zIndex: 20, pointerEvents: 'none' }}>
      <Chip
        label={text}
        color={color}
        size="small"
        sx={{
          fontSize: '0.65rem',
          height: 22,
          bgcolor: color === 'default' ? 'rgba(13,12,26,0.85)' : undefined,
          borderColor: color === 'default' ? 'divider' : undefined,
          border: '1px solid',
        }}
      />
    </Box>
  )
}

const LEFT_PANEL_MIN = 160
const LEFT_PANEL_MAX = 400
const LEFT_PANEL_DEFAULT = 224 // w-56

// ─── App ───────────────────────────────────────────────────────────────────────
export default function App() {
  const { showHierarchy, showProperties, showChat, toggleChat } = useEditorStore()

  const [leftPanelWidth, setLeftPanelWidth] = useState(LEFT_PANEL_DEFAULT)
  const isDraggingLeft = useRef(false)
  const dragStartX = useRef(0)
  const dragStartWidth = useRef(0)

  // AR 預覽模式
  const [arMode, setArMode] = useState(false)

  const onLeftResizeMouseDown = useCallback((e: React.MouseEvent) => {
    e.preventDefault()
    isDraggingLeft.current = true
    dragStartX.current = e.clientX
    dragStartWidth.current = leftPanelWidth
  }, [leftPanelWidth])

  useEffect(() => {
    const onMouseMove = (e: MouseEvent) => {
      if (!isDraggingLeft.current) return
      const delta = e.clientX - dragStartX.current
      const newWidth = Math.min(LEFT_PANEL_MAX, Math.max(LEFT_PANEL_MIN, dragStartWidth.current + delta))
      setLeftPanelWidth(newWidth)
    }
    const onMouseUp = () => {
      isDraggingLeft.current = false
    }
    window.addEventListener('mousemove', onMouseMove)
    window.addEventListener('mouseup', onMouseUp)
    return () => {
      window.removeEventListener('mousemove', onMouseMove)
      window.removeEventListener('mouseup', onMouseUp)
    }
  }, [])

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', width: '100%', height: '100%', bgcolor: 'background.default', color: 'text.primary' }}>
      <AutoSave />

      {/* ── MenuBar ── */}
      <MenuBar />

      {/* ── Toolbar ── */}
      <Toolbar onARPreview={() => setArMode(true)} />

      {/* ── 主體區域 ── */}
      <Box sx={{ display: 'flex', flex: 1, minHeight: 0 }}>

        {/* 左側面板 */}
        {(showHierarchy || showProperties) && (
          <Box
            sx={{
              flexShrink: 0,
              display: 'flex',
              flexDirection: 'column',
              borderRight: '1px solid',
              borderColor: 'divider',
              bgcolor: 'background.paper',
              position: 'relative',
            }}
            style={{ width: leftPanelWidth }}
          >
            {/* 場景 Hierarchy */}
            {showHierarchy && (
              <Box sx={{
                display: 'flex', flexDirection: 'column', minHeight: 0, flex: 1,
                borderBottom: showProperties ? '1px solid' : 'none',
                borderColor: 'divider',
              }}>
                <Box sx={{
                  px: 1.5, py: 0.75, fontSize: '0.65rem', fontWeight: 700,
                  color: 'text.secondary', bgcolor: 'background.default',
                  borderBottom: '1px solid', borderColor: 'divider',
                  textTransform: 'uppercase', letterSpacing: '0.1em',
                  userSelect: 'none',
                }}>
                  場景
                </Box>
                <Box sx={{ flex: 1, minHeight: 0, overflow: 'hidden' }}>
                  <SceneTree />
                </Box>
              </Box>
            )}

            {/* 屬性面板 */}
            {showProperties && (
              <Box sx={{ display: 'flex', flexDirection: 'column', minHeight: 0, flex: 1 }}>
                <Box sx={{
                  px: 1.5, py: 0.75, fontSize: '0.65rem', fontWeight: 700,
                  color: 'text.secondary', bgcolor: 'background.default',
                  borderBottom: '1px solid', borderColor: 'divider',
                  textTransform: 'uppercase', letterSpacing: '0.1em',
                  userSelect: 'none',
                }}>
                  屬性
                </Box>
                <Box sx={{ flex: 1, minHeight: 0, overflowY: 'auto' }}>
                  <PropertiesPanel />
                </Box>
              </Box>
            )}

            {/* 拖曳把手 */}
            <Box
              onMouseDown={onLeftResizeMouseDown}
              sx={{
                position: 'absolute', top: 0, right: 0, height: '100%', width: 6,
                cursor: 'col-resize', zIndex: 10,
                transition: 'background-color 0.15s',
                '&:hover': { bgcolor: 'rgba(245,158,11,0.35)' },
                '&:active': { bgcolor: 'rgba(245,158,11,0.55)' },
              }}
              title="拖曳調整寬度"
            />
          </Box>
        )}

        {/* 中間：3D 視口 */}
        <Box sx={{ flex: 1, minWidth: 0, position: 'relative' }}>
          <Viewport />
          <AutoSaveStatusBadge />

          {/* AI Chat 切換按鈕 */}
          {!showChat && (
            <Tooltip title="開啟 AI 助理">
              <Box
                onClick={toggleChat}
                sx={{
                  position: 'absolute', top: 12, right: 12, zIndex: 10,
                  px: 1.5, py: 0.75,
                  bgcolor: 'secondary.main', color: 'secondary.contrastText',
                  borderRadius: 1.5, fontSize: '0.72rem', fontWeight: 700,
                  cursor: 'pointer', boxShadow: 3,
                  transition: 'background-color 0.2s',
                  userSelect: 'none',
                  '&:hover': { bgcolor: 'secondary.dark' },
                }}
              >
                🤖 AI 助理
              </Box>
            </Tooltip>
          )}
        </Box>

        {/* 右側：AI Chatbot */}
        {showChat && (
          <Box sx={{
            width: 320, flexShrink: 0, display: 'flex', flexDirection: 'column',
            borderLeft: '1px solid', borderColor: 'divider', position: 'relative',
            bgcolor: 'background.paper',
          }}>
            <Tooltip title="隱藏 AI 助理" placement="left">
              <IconButton
                size="small"
                onClick={toggleChat}
                sx={{ position: 'absolute', top: 6, right: 6, zIndex: 10 }}
              >
                ✕
              </IconButton>
            </Tooltip>
            <ChatPanel />
          </Box>
        )}
      </Box>

      {/* 全域 Dialog 管理器 */}
      <DialogManager />

      {/* AR 預覽覆蓋層（position: fixed，覆蓋在最上層） */}
      {arMode && <ARPreview onExit={() => setArMode(false)} />}
    </Box>
  )
}
