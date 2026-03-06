import { useEffect, useState, useRef } from 'react'
import Box from '@mui/material/Box'
import ToggleButton from '@mui/material/ToggleButton'
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup'
import Button from '@mui/material/Button'
import Divider from '@mui/material/Divider'
import Tooltip from '@mui/material/Tooltip'
import Typography from '@mui/material/Typography'
import Popover from '@mui/material/Popover'
import CircularProgress from '@mui/material/CircularProgress'
import { useSceneStore } from '../../store/sceneStore'
import type { TransformMode } from '../../store/sceneStore'
import { usePointCloudStore } from '../../store/pointCloudStore'
import { loadAnimationIndex, filterByType } from '../../services/animationCatalog'
import type { AnimationTemplate } from '../../services/animationCatalog'
import PointCloudDialog from '../dialogs/PointCloudDialog'

const TRANSFORM_MODES: { mode: TransformMode; label: string; title: string; key: string }[] = [
  { mode: 'translate', label: '↔ Move', title: '移動 (W)', key: 'w' },
  { mode: 'rotate', label: '↻ Rotate', title: '旋轉 (E)', key: 'e' },
  { mode: 'scale', label: '⇲ Scale', title: '縮放 (R)', key: 'r' },
]

export default function Toolbar({ onARPreview }: { onARPreview?: () => void } = {}) {
  const {
    clearScene, selectedId, removeObject, duplicateObject,
    transformMode, setTransformMode,
    transformSpace, toggleTransformSpace,
    undo, redo, past, future,
    addObject, objects,
  } = useSceneStore()

  const MAX_PARTICLES = 4
  const particleCount = objects.filter((o) => o.source === 'particle').length
  const particleLimitReached = particleCount >= MAX_PARTICLES
  const selectedObj = objects.find((o) => o.id === selectedId)
  const canDuplicate = !selectedObj || selectedObj.source !== 'particle' || particleCount < MAX_PARTICLES

  // ─── 點雲對話框 ───
  const [pointCloudDialogOpen, setPointCloudDialogOpen] = useState(false)
  const hasPointCloud = usePointCloudStore((s) => !!s.pointCloud)

  // ─── WebXR AR 支援偵測（包含 webcam fallback）───
  // 'detecting' | 'xr' | 'webcam' | 'none'
  const [arMode, setArMode] = useState<'detecting' | 'xr' | 'webcam' | 'none'>('detecting')
  useEffect(() => {
    // Step 1: 检查 WebXR AR
    const checkXR = navigator.xr
      ? navigator.xr.isSessionSupported('immersive-ar').catch(() => false)
      : Promise.resolve(false)

    // Step 2: 检查 Webcam
    const checkWebcam = navigator.mediaDevices?.enumerateDevices
      ? navigator.mediaDevices.enumerateDevices()
        .then((devices) => devices.some((d) => d.kind === 'videoinput'))
        .catch(() => false)
      : Promise.resolve(false)

    Promise.all([checkXR, checkWebcam]).then(([xrOk, camOk]) => {
      if (xrOk) setArMode('xr')
      else if (camOk) setArMode('webcam')
      else setArMode('none')
    })
  }, [])

  // ─── 粒子效果 PopoverState ───
  const [particleAnchor, setParticleAnchor] = useState<HTMLElement | null>(null)
  const [particleTemplates, setParticleTemplates] = useState<AnimationTemplate[]>([])
  const [particleLoading, setParticleLoading] = useState(false)
  const loadedRef = useRef(false)

  const openParticleMenu = (e: React.MouseEvent<HTMLElement>) => {
    setParticleAnchor(e.currentTarget)
    if (!loadedRef.current) {
      setParticleLoading(true)
      loadAnimationIndex()
        .then((idx) => {
          setParticleTemplates(filterByType(idx.animations, 'particle_effect'))
          loadedRef.current = true
        })
        .catch(console.error)
        .finally(() => setParticleLoading(false))
    }
  }

  const handleAddParticle = (tmpl: AnimationTemplate) => {
    addObject({
      source: 'particle',
      name: tmpl.name,
      particleTemplateId: tmpl.id,
      position: [0, 0.5, 0],
    })
    setParticleAnchor(null)
  }

  // ─── 鍵盤快捷鍵 ───
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return
      if (e.key === 'w') setTransformMode('translate')
      if (e.key === 'e') setTransformMode('rotate')
      if (e.key === 'r') setTransformMode('scale')
      if (e.key === 'x') toggleTransformSpace()
      if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key === 'z') { e.preventDefault(); undo() }
      if ((e.ctrlKey || e.metaKey) && (e.shiftKey && e.key === 'z' || e.key === 'y')) { e.preventDefault(); redo() }
      if ((e.ctrlKey || e.metaKey) && e.key === 'd' && selectedId) { e.preventDefault(); if (canDuplicate) duplicateObject(selectedId) }
      if ((e.key === 'Delete' || e.key === 'Backspace') && selectedId) { e.preventDefault(); removeObject(selectedId) }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [selectedId, canDuplicate, setTransformMode, toggleTransformSpace, undo, redo, removeObject, duplicateObject])

  return (
    <Box sx={{
      display: 'flex', alignItems: 'center', gap: 1, px: 1.5, py: 0.75,
      bgcolor: 'background.default', borderBottom: '1px solid', borderColor: 'divider',
      minHeight: 44, flexShrink: 0, userSelect: 'none',
    }}>
      {/* Brand */}
      <Typography
        variant="caption"
        sx={{
          fontWeight: 800, fontSize: '0.8rem', mr: 1,
          background: 'linear-gradient(90deg, #f59e0b, #a78bfa)',
          WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
          whiteSpace: 'nowrap',
        }}
      >
        EasyUse AR Editor
      </Typography>

      <Divider orientation="vertical" flexItem sx={{ mx: 0.5 }} />

      {/* Transform 模式 */}
      <ToggleButtonGroup
        value={transformMode}
        exclusive
        onChange={(_, val) => { if (val) setTransformMode(val) }}
        size="small"
      >
        {TRANSFORM_MODES.map(({ mode, label, title }) => (
          <Tooltip key={mode} title={title}>
            <ToggleButton value={mode}>
              {label}
            </ToggleButton>
          </Tooltip>
        ))}
      </ToggleButtonGroup>

      <Divider orientation="vertical" flexItem sx={{ mx: 0.5 }} />

      {/* 新增粒子效果 */}
      <Tooltip title={particleLimitReached ? `粒子物件已達上限（最多 ${MAX_PARTICLES} 個）` : `在場景中獨立新增粒子效果（目前 ${particleCount}/${MAX_PARTICLES}）`}>
        <span>
          <Button
            size="small"
            variant="outlined"
            onClick={particleLimitReached ? undefined : openParticleMenu}
            disabled={particleLimitReached}
            sx={{ minWidth: 0, px: 1.2, borderColor: 'divider', color: 'text.secondary', '&:hover': { borderColor: 'secondary.main', color: 'secondary.main' } }}
          >
            ✨ Particle {particleCount}/{MAX_PARTICLES}
          </Button>
        </span>
      </Tooltip>


      {/* Particle 選擇 Popover */}
      <Popover
        open={Boolean(particleAnchor)}
        anchorEl={particleAnchor}
        onClose={() => setParticleAnchor(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
        transformOrigin={{ vertical: 'top', horizontal: 'left' }}
        slotProps={{ paper: { sx: { bgcolor: 'background.paper', border: '1px solid', borderColor: 'divider', mt: 0.5 } } }}
      >
        <Box sx={{ p: 1.5, width: 220 }}>
          <Typography sx={{ fontSize: '0.65rem', fontWeight: 700, color: 'text.secondary', textTransform: 'uppercase', letterSpacing: '0.1em', mb: 1 }}>
            選擇粒子效果
          </Typography>
          {particleLoading ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', py: 2 }}>
              <CircularProgress size={20} />
            </Box>
          ) : (
            <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 0.75 }}>
              {particleTemplates.map((tmpl) => (
                <Box
                  key={tmpl.id}
                  onClick={() => handleAddParticle(tmpl)}
                  sx={{
                    display: 'flex', flexDirection: 'column', alignItems: 'center',
                    border: '1px solid', borderColor: 'divider', borderRadius: 1.5,
                    p: 0.75, cursor: 'pointer', gap: 0.5,
                    transition: 'all 0.15s',
                    '&:hover': { borderColor: 'secondary.main', bgcolor: 'action.hover' },
                  }}
                >
                  <Typography sx={{ fontSize: '1.4rem', lineHeight: 1 }}>{tmpl.icon}</Typography>
                  <Typography sx={{ fontSize: '0.58rem', color: 'text.secondary', textAlign: 'center', lineHeight: 1.2 }}>
                    {tmpl.name}
                  </Typography>
                </Box>
              ))}
            </Box>
          )}
        </Box>
      </Popover>

      <Divider orientation="vertical" flexItem sx={{ mx: 0.5 }} />

      {/* 空間掃描 / 點雲 */}
      <Tooltip title={hasPointCloud ? '管理點雲 / 空間掃描' : '載入空間掃描點雲'}>
        <Button
          size="small"
          variant="outlined"
          onClick={() => setPointCloudDialogOpen(true)}
          sx={{
            minWidth: 0, px: 1.2,
            borderColor: hasPointCloud ? 'rgba(96,165,250,0.5)' : 'divider',
            color: hasPointCloud ? '#60a5fa' : 'text.secondary',
            '&:hover': { borderColor: '#60a5fa', color: '#60a5fa' },
          }}
        >
          🌐 {hasPointCloud ? 'Scan ✓' : 'Scan'}
        </Button>
      </Tooltip>
      <PointCloudDialog
        open={pointCloudDialogOpen}
        onClose={() => setPointCloudDialogOpen(false)}
      />

      <Divider orientation="vertical" flexItem sx={{ mx: 0.5 }} />
      <Tooltip title={`切換座標空間 (X)\n目前：${transformSpace === 'world' ? 'Global（世界座標）' : 'Local（物件座標）'}`}>
        <ToggleButton
          value="local"
          selected={transformSpace === 'local'}
          onChange={toggleTransformSpace}
          size="small"
        >
          {transformSpace === 'world' ? '🌐 Global' : '📦 Local'}
        </ToggleButton>
      </Tooltip>

      <Divider orientation="vertical" flexItem sx={{ mx: 0.5 }} />

      {/* Undo / Redo */}
      <Tooltip title="復原 (Ctrl+Z)">
        <span>
          <Button
            size="small"
            variant="outlined"
            onClick={undo}
            disabled={past.length === 0}
            sx={{ minWidth: 0, px: 1.2, borderColor: 'divider', color: 'text.secondary', '&:hover': { borderColor: 'primary.main' } }}
          >
            ↩ Undo
          </Button>
        </span>
      </Tooltip>
      <Tooltip title="重做 (Ctrl+Y)">
        <span>
          <Button
            size="small"
            variant="outlined"
            onClick={redo}
            disabled={future.length === 0}
            sx={{ minWidth: 0, px: 1.2, borderColor: 'divider', color: 'text.secondary', '&:hover': { borderColor: 'primary.main' } }}
          >
            ↪ Redo
          </Button>
        </span>
      </Tooltip>

      {/* 加隔線 */}
      {selectedId && <Divider orientation="vertical" flexItem sx={{ mx: 0.5 }} />}

      {/* 複製 / 刪除（選取時顯示） */}
      {selectedId && (
        <>
          <Tooltip title={canDuplicate ? '複製選取物件 (Ctrl+D)' : `粒子物件已達上限（最多 ${MAX_PARTICLES} 個）`}>
            <span>
              <Button
                size="small"
                variant="outlined"
                onClick={() => canDuplicate && duplicateObject(selectedId)}
                disabled={!canDuplicate}
                sx={{ minWidth: 0, px: 1.2, borderColor: 'divider', color: 'text.secondary', '&:hover': { borderColor: 'primary.main' } }}
              >
                ⧉ Duplicate
              </Button>
            </span>
          </Tooltip>
          <Tooltip title="刪除選取物件 (Delete)">
            <Button
              size="small"
              variant="outlined"
              onClick={() => removeObject(selectedId)}
              sx={{
                minWidth: 0, px: 1.2,
                borderColor: 'rgba(248,113,113,0.3)',
                color: 'error.main',
                '&:hover': { borderColor: 'error.main', bgcolor: 'rgba(248,113,113,0.08)' },
              }}
            >
              🗑 Delete
            </Button>
          </Tooltip>
        </>
      )}

      {/* ─── 右側群組：AR 預覽 + Clear ─── */}
      <Box sx={{ ml: 'auto', display: 'flex', alignItems: 'center', gap: 1 }}>

        {/* AR 預覽（僅在有傳入 onARPreview 時顯示） */}
        {onARPreview !== undefined && (
          <>
            <Tooltip
              title={
                arMode === 'detecting'
                  ? '正在偵測裝置支援…'
                  : arMode === 'xr'
                    ? '在 AR 中預覽場景（需 Android Chrome）'
                    : arMode === 'webcam'
                      ? '使用 Webcam 模擬 AR 預覽'
                      : '未偵測到相機房，無法啟動 AR 預覽'
              }
            >
              <span>
                <Button
                  size="small"
                  variant="outlined"
                  disabled={arMode === 'detecting' || arMode === 'none'}
                  onClick={onARPreview}
                  sx={{
                    minWidth: 0, px: 1.2,
                    borderColor: (arMode === 'xr' || arMode === 'webcam') ? 'rgba(245,158,11,0.5)' : 'divider',
                    color: (arMode === 'xr' || arMode === 'webcam') ? '#f59e0b' : 'text.secondary',
                    '&:hover': {
                      borderColor: '#f59e0b',
                      bgcolor: 'rgba(245,158,11,0.08)',
                    },
                    '&.Mui-disabled': {
                      borderColor: 'divider',
                      color: 'text.disabled',
                    },
                  }}
                >
                  {arMode === 'webcam' ? '📷 AR 預覽' : '📱 AR 預覽'}
                </Button>
              </span>
            </Tooltip>

            <Divider orientation="vertical" flexItem sx={{ mx: 0.5 }} />
          </>
        )}

        {/* 清空場景 */}
        <Tooltip title="清空場景">
          <Button
            size="small"
            variant="outlined"
            onClick={() => { if (confirm('確定要清空場景嗎？')) clearScene() }}
            sx={{
              minWidth: 0, px: 1.2,
              borderColor: 'divider', color: 'text.secondary',
              '&:hover': { borderColor: 'warning.main', color: 'warning.main' },
            }}
          >
            ⊘ Clear
          </Button>
        </Tooltip>

      </Box>
    </Box>
  )
}
