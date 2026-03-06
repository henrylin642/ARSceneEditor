import { useState, useEffect } from 'react'
import Box from '@mui/material/Box'
import Tabs from '@mui/material/Tabs'
import Tab from '@mui/material/Tab'
import Typography from '@mui/material/Typography'
import TextField from '@mui/material/TextField'
import Slider from '@mui/material/Slider'
import Switch from '@mui/material/Switch'
import FormControlLabel from '@mui/material/FormControlLabel'
import Divider from '@mui/material/Divider'
import Tooltip from '@mui/material/Tooltip'
import CircularProgress from '@mui/material/CircularProgress'
import { useSceneStore } from '../../store/sceneStore'
import type { SceneObject, AnimationParams, ParticleParams } from '../../types/scene'
import type { AnimationTemplate } from '../../services/animationCatalog'
import { loadAnimationIndex, filterByType } from '../../services/animationCatalog'
import MaterialEditor from './MaterialEditor'

const RAD2DEG = 180 / Math.PI
const DEG2RAD = Math.PI / 180
function radToDeg(rad: number): number { const d = (rad * RAD2DEG) % 360; return d < 0 ? d + 360 : d }
function degToRad(deg: number): number { return deg * DEG2RAD }

// ─── 通用三軸輸入元件 ────────────────────────────────────────────────────────

function AxisRow({
  label, value, onChange, onCommit, step = 0.1, min, max,
}: {
  label: string
  value: [number, number, number]
  onChange: (v: [number, number, number]) => void
  onCommit: (v: [number, number, number]) => void
  step?: number
  min?: number
  max?: number
}) {
  const axes = ['X', 'Y', 'Z'] as const
  const axisColors = { X: '#f87171', Y: '#4ade80', Z: '#60a5fa' }
  return (
    <Box mb={1.5}>
      <Typography sx={{ fontSize: '0.65rem', color: 'text.secondary', mb: 0.5, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
        {label}
      </Typography>
      <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 0.75 }}>
        {axes.map((axis, i) => (
          <Box key={axis} sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
            <Typography sx={{ fontSize: '0.6rem', fontWeight: 700, color: axisColors[axis], minWidth: 10, fontFamily: 'monospace' }}>
              {axis}
            </Typography>
            <TextField
              type="number"
              size="small"
              value={Number(value[i].toFixed(3))}
              inputProps={{ step, min, max, style: { padding: '3px 6px', fontSize: '0.72rem' } }}
              sx={{ flex: 1 }}
              onChange={(e) => {
                const next = [...value] as [number, number, number]
                next[i] = parseFloat(e.target.value) || 0
                onChange(next)
              }}
              onBlur={(e) => {
                const next = [...value] as [number, number, number]
                next[i] = parseFloat(e.target.value) || 0
                onCommit(next)
              }}
            />
          </Box>
        ))}
      </Box>
    </Box>
  )
}

function RotationAxis({
  label, value, onChange, onCommit,
}: {
  label: string
  value: [number, number, number]
  onChange: (v: [number, number, number]) => void
  onCommit: (v: [number, number, number]) => void
}) {
  const axes = ['X', 'Y', 'Z'] as const
  const axisColors = { X: '#f87171', Y: '#4ade80', Z: '#60a5fa' }
  const degValue = value.map(radToDeg) as [number, number, number]
  return (
    <Box mb={1.5}>
      <Typography sx={{ fontSize: '0.65rem', color: 'text.secondary', mb: 0.5, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
        {label}
      </Typography>
      <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 0.75 }}>
        {axes.map((axis, i) => (
          <Box key={axis} sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
            <Typography sx={{ fontSize: '0.6rem', fontWeight: 700, color: axisColors[axis], minWidth: 10, fontFamily: 'monospace' }}>
              {axis}
            </Typography>
            <TextField
              type="number"
              size="small"
              value={Number(degValue[i].toFixed(1))}
              inputProps={{ step: 1, min: 0, max: 360, style: { padding: '3px 6px', fontSize: '0.72rem' } }}
              sx={{ flex: 1 }}
              onChange={(e) => {
                const next = [...value] as [number, number, number]
                next[i] = degToRad(parseFloat(e.target.value) || 0)
                onChange(next)
              }}
              onBlur={(e) => {
                const next = [...value] as [number, number, number]
                next[i] = degToRad(parseFloat(e.target.value) || 0)
                onCommit(next)
              }}
            />
          </Box>
        ))}
      </Box>
    </Box>
  )
}

// ─── 動畫面板 ────────────────────────────────────────────────────────────────

function AnimationPanel({ obj }: { obj: SceneObject }) {
  const { updateObject } = useSceneStore()
  const [templates, setTemplates] = useState<AnimationTemplate[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadAnimationIndex()
      .then((idx) => setTemplates(idx.animations))
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [])

  const currentAnim = obj.animation?.objectAnimation ?? null
  const filtered = filterByType(templates, 'object_animation')

  const animParams: AnimationParams = obj.animation?.animationParams ?? {}

  const updateAnimParams = (patch: Partial<AnimationParams>) => {
    const base = obj.animation ?? { objectAnimation: null, particleEffect: null }
    updateObject(obj.id, { animation: { ...base, animationParams: { ...animParams, ...patch } } }, true)
  }

  const handleSelect = (id: string | null) => {
    const base = obj.animation ?? { objectAnimation: null, particleEffect: null }
    updateObject(obj.id, { animation: { ...base, objectAnimation: id } }, true)
  }

  return (
    <Box sx={{ flex: 1, overflowY: 'auto', px: 1.5, py: 1.5 }}>
      {/* 目前套用提示 */}
      {currentAnim && (
        <Typography sx={{ fontSize: '0.65rem', color: 'success.main', mb: 1.5 }}>
          ✓ 已套用：{templates.find((t) => t.id === currentAnim)?.name ?? currentAnim}
        </Typography>
      )}

      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
          <CircularProgress size={24} />
        </Box>
      ) : (
        <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 0.75 }}>
          {/* 無 - 清除卡片 */}
          <Box
            onClick={() => handleSelect(null)}
            sx={{
              display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
              border: '1px solid',
              borderColor: currentAnim === null ? 'secondary.main' : 'divider',
              borderRadius: 1.5, p: 1, cursor: 'pointer', gap: 0.5,
              bgcolor: currentAnim === null ? 'action.selected' : 'transparent',
              transition: 'all 0.15s',
              '&:hover': { borderColor: 'secondary.light', bgcolor: 'action.hover' },
            }}
          >
            <Typography sx={{ fontSize: '1.3rem', lineHeight: 1 }}>🚫</Typography>
            <Typography sx={{ fontSize: '0.6rem', color: 'text.secondary', textAlign: 'center' }}>無</Typography>
          </Box>

          {/* 模板卡片 */}
          {filtered.map((tmpl) => (
            <Box
              key={tmpl.id}
              onClick={() => handleSelect(tmpl.id)}
              sx={{
                display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
                border: '1px solid',
              borderColor: currentAnim === tmpl.id ? 'secondary.main' : 'divider',
              borderRadius: 1.5, p: 1, cursor: 'pointer', gap: 0.5,
              bgcolor: currentAnim === tmpl.id ? 'action.selected' : 'transparent',
                transition: 'all 0.15s',
                '&:hover': { borderColor: 'secondary.light', bgcolor: 'action.hover' },
              }}
            >
              <Typography sx={{ fontSize: '1.3rem', lineHeight: 1 }}>{tmpl.icon}</Typography>
              <Typography sx={{ fontSize: '0.6rem', color: 'text.secondary', textAlign: 'center', lineHeight: 1.2 }}>
                {tmpl.name}
              </Typography>
            </Box>
          ))}
        </Box>
      )}

      {/* ─ 物件動畫參數 ─ */}
      {currentAnim && (
        <Box mt={2}>
          <Divider sx={{ mb: 1.5 }} />
          <Typography sx={{ fontSize: '0.6rem', color: 'text.disabled', textTransform: 'uppercase', letterSpacing: '0.1em', fontWeight: 700, mb: 1.5 }}>
            動畫參數
          </Typography>
          {/* 速度 */}
          <Box mb={2}>
            <Typography sx={{ fontSize: '0.7rem', color: 'text.secondary', mb: 0.5 }}>
              播放速度
              <Box component="span" sx={{ ml: 1, fontFamily: 'monospace', color: 'text.primary' }}>
                {(animParams.speed ?? 1).toFixed(2)}x
              </Box>
            </Typography>
            <Slider
              min={0.1} max={3} step={0.05}
              value={animParams.speed ?? 1}
              onChange={(_, v) => updateAnimParams({ speed: v as number })}
              marks={[{ value: 1, label: '原速' }]}
              sx={{ '& .MuiSlider-markLabel': { fontSize: '0.6rem' } }}
            />
          </Box>
          {/* 循環 */}
          <FormControlLabel
            control={
              <Switch
                size="small"
                checked={animParams.loop ?? true}
                onChange={(e) => updateAnimParams({ loop: e.target.checked })}
              />
            }
            label={<Typography sx={{ fontSize: '0.72rem', color: 'text.secondary' }}>循環播放</Typography>}
          />
        </Box>
      )}

    </Box>
  )
}

// ─── 獨立粒子物件的粒子首頁 ───────────────────────────────────────────────────

interface ParticleImageInfo { file: string; label: string }

function ParticleTemplatePanel({ obj }: { obj: SceneObject }) {
  const { updateObject } = useSceneStore()
  const [templates, setTemplates] = useState<AnimationTemplate[]>([])
  const [loading, setLoading] = useState(true)
  // 圖片索引：templateId → 圖片清單
  const [particleImages, setParticleImages] = useState<ParticleImageInfo[]>([])

  useEffect(() => {
    loadAnimationIndex()
      .then((idx) => setTemplates(filterByType(idx.animations, 'particle_effect')))
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [])

  // 載入該模板的可用粒子圖片
  useEffect(() => {
    if (!obj.particleTemplateId) { setParticleImages([]); return }
    fetch('/assets/animation/particles_images/index.json')
      .then((r) => r.json())
      .then((idx: { images: Record<string, ParticleImageInfo[]> }) => {
        setParticleImages(idx.images[obj.particleTemplateId!] ?? [])
      })
      .catch(() => setParticleImages([]))
  }, [obj.particleTemplateId])

  const pp: ParticleParams = obj.particleParams ?? {}

  const updateParams = (patch: Partial<ParticleParams>) => {
    updateObject(obj.id, { particleParams: { ...pp, ...patch } }, true)
  }

  const handleSelect = (id: string) => {
    updateObject(obj.id, { particleTemplateId: id, name: templates.find((t) => t.id === id)?.name ?? obj.name }, true)
  }

  // 漸層色（預設：若無則為 5 個白色）
  const DEFAULT_GRADIENT: [string, string, string, string, string] = ['#ffffff', '#ffffff', '#ffffff', '#ffffff', '#ffffff']
  const gradientColors: [string, string, string, string, string] = (pp.gradientColors ?? DEFAULT_GRADIENT) as [string,string,string,string,string]
  const gradientActive = !!pp.gradientColors
  const gradLabels = ['中心', '25%', '50%', '75%', '外緣']

  // 漸層預覽 CSS（linear-gradient 僅用於 UI 預覽）
  const gradientPreviewCss = `linear-gradient(to right, ${gradientColors.join(', ')}, transparent)`

  return (
    <Box sx={{ flex: 1, overflowY: 'auto', px: 1.5, py: 1.5 }}>
      <Typography sx={{ fontSize: '0.65rem', color: 'text.secondary', mb: 1.5 }}>選擇粒子效果模板</Typography>
      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
          <CircularProgress size={24} />
        </Box>
      ) : (
        <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 0.75 }}>
          {templates.map((tmpl) => (
            <Box
              key={tmpl.id}
              onClick={() => handleSelect(tmpl.id)}
              sx={{
                display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
                border: '1px solid',
                borderColor: obj.particleTemplateId === tmpl.id ? 'secondary.main' : 'divider',
                borderRadius: 1.5, p: 1, cursor: 'pointer', gap: 0.5,
                bgcolor: obj.particleTemplateId === tmpl.id ? 'action.selected' : 'transparent',
                transition: 'all 0.15s',
                '&:hover': { borderColor: 'secondary.light', bgcolor: 'action.hover' },
              }}
            >
              <Typography sx={{ fontSize: '1.3rem', lineHeight: 1 }}>{tmpl.icon}</Typography>
              <Typography sx={{ fontSize: '0.6rem', color: 'text.secondary', textAlign: 'center', lineHeight: 1.2 }}>
                {tmpl.name}
              </Typography>
            </Box>
          ))}
        </Box>
      )}

      {/* 粒子參數 */}
      {obj.particleTemplateId && (
        <Box mt={2}>
          <Divider sx={{ mb: 1.5 }} />
          <Typography sx={{ fontSize: '0.6rem', color: 'text.disabled', textTransform: 'uppercase', letterSpacing: '0.1em', fontWeight: 700, mb: 1.5 }}>
            粒子參數
          </Typography>
          <Box mb={2}>
            <Typography sx={{ fontSize: '0.7rem', color: 'text.secondary', mb: 0.5 }}>
              發射速率
              <Box component="span" sx={{ ml: 1, fontFamily: 'monospace', color: 'text.primary' }}>{(pp.rateMultiplier ?? 1).toFixed(2)}x</Box>
            </Typography>
            <Slider min={0.1} max={5} step={0.1} value={pp.rateMultiplier ?? 1}
              onChange={(_, v) => updateParams({ rateMultiplier: v as number })}
              marks={[{ value: 1, label: '原速' }]}
              sx={{ '& .MuiSlider-markLabel': { fontSize: '0.6rem' } }}
            />
          </Box>
          <Box mb={2}>
            <Typography sx={{ fontSize: '0.7rem', color: 'text.secondary', mb: 0.5 }}>
              粒子大小
              <Box component="span" sx={{ ml: 1, fontFamily: 'monospace', color: 'text.primary' }}>{(pp.sizeMultiplier ?? 1).toFixed(2)}x</Box>
            </Typography>
            <Slider min={0.1} max={10} step={0.05} value={pp.sizeMultiplier ?? 1}
              onChange={(_, v) => updateParams({ sizeMultiplier: v as number })}
              marks={[{ value: 1, label: '原大小' }]}
              sx={{ '& .MuiSlider-markLabel': { fontSize: '0.6rem' } }}
            />
          </Box>
          <Box mb={2}>
            <Typography sx={{ fontSize: '0.7rem', color: 'text.secondary', mb: 0.5 }}>
              重力 Y
              <Box component="span" sx={{ ml: 1, fontFamily: 'monospace', color: 'text.primary' }}>{(pp.gravityY ?? 0).toFixed(2)}</Box>
            </Typography>
            <Slider min={-5} max={5} step={0.1} value={pp.gravityY ?? 0}
              onChange={(_, v) => updateParams({ gravityY: v as number })}
              marks={[{ value: 0, label: '無重力' }]}
              sx={{ '& .MuiSlider-markLabel': { fontSize: '0.6rem' } }}
            />
          </Box>

          {/* ─── 漸層顏色 ─────────────────────────────────────────────────── */}
          <Divider sx={{ mb: 1.5 }} />
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1 }}>
            <Typography sx={{ fontSize: '0.6rem', color: 'text.disabled', textTransform: 'uppercase', letterSpacing: '0.1em', fontWeight: 700 }}>
              漸層顏色（中心 → 外緣）
            </Typography>
            <FormControlLabel
              control={
                <Switch
                  size="small"
                  checked={gradientActive}
                  onChange={(e) => {
                    if (e.target.checked) {
                      updateParams({ gradientColors: ['#ffdd77', '#ff8800', '#ff3300', '#880000', '#220000'] })
                    } else {
                      const next = { ...pp }; delete next.gradientColors
                      updateObject(obj.id, { particleParams: next }, true)
                    }
                  }}
                />
              }
              label={<Typography sx={{ fontSize: '0.65rem', color: 'text.secondary' }}>{gradientActive ? '啟用' : '關閉'}</Typography>}
              labelPlacement="start"
              sx={{ mr: 0, ml: 0 }}
            />
          </Box>

          {/* 漸層預覽條 */}
          <Box sx={{
            height: 8, borderRadius: 1, mb: 1.5,
            background: gradientPreviewCss,
            opacity: gradientActive ? 1 : 0.3,
            border: '1px solid', borderColor: 'divider',
          }} />

          {/* 5 色票 */}
          <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 0.75, mb: 2 }}>
            {gradientColors.map((color, i) => (
              <Box key={i} sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 0.5, opacity: gradientActive ? 1 : 0.4 }}>
                <input
                  type="color"
                  value={color}
                  disabled={!gradientActive}
                  onChange={(e) => {
                    const next = [...gradientColors] as [string,string,string,string,string]
                    next[i] = e.target.value
                    updateParams({ gradientColors: next })
                  }}
                  style={{
                    width: 28, height: 28, border: '1px solid #444',
                    background: 'none', cursor: gradientActive ? 'pointer' : 'default',
                    borderRadius: 4, padding: 2,
                  }}
                />
                <Typography sx={{ fontSize: '0.52rem', color: 'text.disabled', textAlign: 'center' }}>
                  {gradLabels[i]}
                </Typography>
              </Box>
            ))}
          </Box>

          {/* ─── 粒子圖片 ─────────────────────────────────────────────────── */}
          {particleImages.length > 0 && (
            <>
              <Divider sx={{ mb: 1.5 }} />
              <Typography sx={{ fontSize: '0.6rem', color: 'text.disabled', textTransform: 'uppercase', letterSpacing: '0.1em', fontWeight: 700, mb: 1 }}>
                粒子圖片貼圖
              </Typography>
              <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 0.75 }}>
                {/* 無圖片選項 */}
                <Box
                  onClick={() => {
                    const next = { ...pp }; delete next.particleImageIndex
                    updateObject(obj.id, { particleParams: next }, true)
                  }}
                  sx={{
                    display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
                    border: '1px solid',
                    borderColor: (pp.particleImageIndex === undefined || pp.particleImageIndex < 0) ? 'secondary.main' : 'divider',
                    borderRadius: 1.5, p: 0.75, cursor: 'pointer', gap: 0.5, aspectRatio: '1',
                    bgcolor: (pp.particleImageIndex === undefined || pp.particleImageIndex < 0) ? 'action.selected' : 'transparent',
                    '&:hover': { borderColor: 'secondary.light', bgcolor: 'action.hover' },
                  }}
                >
                  <Typography sx={{ fontSize: '1rem', lineHeight: 1 }}>🚫</Typography>
                  <Typography sx={{ fontSize: '0.52rem', color: 'text.secondary', textAlign: 'center' }}>預設</Typography>
                </Box>

                {/* 圖片選項 */}
                {particleImages.map((img, idx) => (
                  <Box
                    key={idx}
                    onClick={() => updateParams({ particleImageIndex: idx })}
                    sx={{
                      display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
                      border: '1px solid',
                      borderColor: pp.particleImageIndex === idx ? 'secondary.main' : 'divider',
                      borderRadius: 1.5, p: 0.5, cursor: 'pointer', gap: 0.4, aspectRatio: '1',
                      bgcolor: pp.particleImageIndex === idx ? 'action.selected' : 'transparent',
                      overflow: 'hidden',
                      '&:hover': { borderColor: 'secondary.light', bgcolor: 'action.hover' },
                    }}
                  >
                    <Box
                      component="img"
                      src={img.file}
                      alt={img.label}
                      sx={{
                        width: '70%', height: '70%', objectFit: 'contain',
                        imageRendering: 'pixelated',
                        filter: 'drop-shadow(0 0 3px rgba(255,255,255,0.5))',
                      }}
                    />
                    <Typography sx={{ fontSize: '0.52rem', color: 'text.secondary', textAlign: 'center', lineHeight: 1.2 }}>
                      {img.label}
                    </Typography>
                  </Box>
                ))}
              </Box>
            </>
          )}
        </Box>
      )}
    </Box>
  )
}

// ─── 物件屬性 ────────────────────────────────────────────────────────────────

function ObjectProperties({ obj }: { obj: SceneObject }) {
  const { updateObject } = useSceneStore()
  const [tab, setTab] = useState(0)
  const live = (changes: Partial<SceneObject>) => updateObject(obj.id, changes, false)
  const commit = (changes: Partial<SceneObject>) => updateObject(obj.id, changes, true)

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      {/* 粒子物件：僅顯示變換 + 粒子 Tab */}
      {obj.source === 'particle' ? (
        <>
          <Tabs value={tab} onChange={(_, v) => setTab(v)}>
            <Tab label="⊹ 變換" />
            <Tab label="✨ 粒子" />
          </Tabs>
          {tab === 0 && (
            <Box sx={{ flex: 1, overflowY: 'auto', px: 1.5, py: 1.5 }}>
              <Box mb={1.5}>
                <Typography sx={{ fontSize: '0.65rem', color: 'text.secondary', mb: 0.5 }}>名稱</Typography>
                <TextField
                  fullWidth size="small" value={obj.name}
                  inputProps={{ style: { fontSize: '0.78rem' } }}
                  onChange={(e) => live({ name: e.target.value })}
                  onBlur={(e) => commit({ name: e.target.value })}
                />
              </Box>
              <AxisRow label="位置 (Position)" value={obj.position} onChange={(v) => live({ position: v })} onCommit={(v) => commit({ position: v })} />
              <AxisRow label="縮放 (Scale)" value={obj.scale} onChange={(v) => live({ scale: v })} onCommit={(v) => commit({ scale: v })} step={0.1} />
              <FormControlLabel
                control={<Switch checked={obj.visible} onChange={(e) => commit({ visible: e.target.checked })} size="small" />}
                label={<Typography sx={{ fontSize: '0.72rem', color: 'text.secondary' }}>可見</Typography>}
              />
            </Box>
          )}
          {tab === 1 && (
            <Box sx={{ flex: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column', minHeight: 0 }}>
              <ParticleTemplatePanel obj={obj} />
            </Box>
          )}
        </>
      ) : (
        /* 一般物件：變換 + 材質 + 動畫 */
        <>
          <Tabs value={tab} onChange={(_, v) => setTab(v)}>
            <Tab label="⊹ 變換" />
            <Tab label="◆ 材質" />
            <Tab label="▶ 動畫" />
          </Tabs>

      {/* 變換頁 */}
      {tab === 0 && (
        <Box sx={{ flex: 1, overflowY: 'auto', px: 1.5, py: 1.5 }}>
          {/* 名稱 */}
          <Box mb={1.5}>
            <Typography sx={{ fontSize: '0.65rem', color: 'text.secondary', mb: 0.5 }}>名稱</Typography>
            <TextField
              fullWidth
              size="small"
              value={obj.name}
              inputProps={{ style: { fontSize: '0.78rem' } }}
              onChange={(e) => live({ name: e.target.value })}
              onBlur={(e) => commit({ name: e.target.value })}
            />
          </Box>

          {/* 顏色（僅 primitive） */}
          {obj.source !== 'asset' && (
            <Box mb={1.5}>
              <Typography sx={{ fontSize: '0.65rem', color: 'text.secondary', mb: 0.5 }}>主色（快速）</Typography>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <input
                  type="color"
                  value={obj.color}
                  onChange={(e) => live({ color: e.target.value })}
                  onBlur={(e) => commit({ color: e.target.value })}
                  style={{ width: 32, height: 32, border: 'none', background: 'none', cursor: 'pointer', borderRadius: 4 }}
                />
                <Typography sx={{ fontSize: '0.7rem', color: 'text.secondary', fontFamily: 'monospace' }}>
                  {obj.color}
                </Typography>
                <Typography sx={{ fontSize: '0.65rem', color: 'text.disabled' }}>(詳細在材質頁)</Typography>
              </Box>
            </Box>
          )}

          <AxisRow
            label="位置 (Position)"
            value={obj.position}
            onChange={(v) => live({ position: v })}
            onCommit={(v) => commit({ position: v })}
          />
          <RotationAxis
            label="旋轉 (Rotation) °"
            value={obj.rotation}
            onChange={(v) => live({ rotation: v })}
            onCommit={(v) => commit({ rotation: v })}
          />
          <AxisRow
            label="縮放 (Scale)"
            value={obj.scale}
            onChange={(v) => live({ scale: v })}
            onCommit={(v) => commit({ scale: v })}
            step={0.1}
          />

          {/* 可見度 */}
          <FormControlLabel
            control={
              <Switch
                checked={obj.visible}
                onChange={(e) => commit({ visible: e.target.checked })}
                size="small"
              />
            }
            label={<Typography sx={{ fontSize: '0.72rem', color: 'text.secondary' }}>可見</Typography>}
          />
        </Box>
      )}

      {/* 材質頁 */}
      {tab === 1 && (
        <Box sx={{ flex: 1, overflowY: 'auto' }}>
          <MaterialEditor obj={obj} />
        </Box>
      )}

      {/* 動畫頁 */}
      {tab === 2 && (
        <Box sx={{ flex: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column', minHeight: 0 }}>
          <AnimationPanel obj={obj} />
        </Box>
      )}
      </>
      )}
    </Box>
  )
}

// ─── 場景整體設定 ────────────────────────────────────────────────────────────

function SceneSettings() {
  const { light, setLight } = useSceneStore()
  const bgColor = light.backgroundColor ?? '#08070f'

  const presets = [
    { label: '暗黑', hex: '#08070f' }, { label: '深藍', hex: '#0a0f1e' },
    { label: '深灰', hex: '#1a1a1a' }, { label: '中灰', hex: '#3a3a3a' },
    { label: '淺灰', hex: '#c8c8c8' }, { label: '白色', hex: '#ffffff' },
  ]

  return (
    <Box sx={{ flex: 1, overflowY: 'auto', px: 1.5, py: 1.5 }}>
      {/* 背景色 */}
      <Box mb={2.5}>
        <Typography sx={{ fontSize: '0.6rem', color: 'text.disabled', textTransform: 'uppercase', letterSpacing: '0.12em', fontWeight: 700, mb: 1 }}>
          視窗背景
        </Typography>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
          <input
            type="color"
            value={bgColor}
            onChange={(e) => setLight({ backgroundColor: e.target.value })}
            title="3D 視窗背景色"
            style={{ width: 36, height: 36, border: '1px solid #2d2b5e', background: 'none', cursor: 'pointer', borderRadius: 6 }}
          />
          <Typography sx={{ fontSize: '0.7rem', color: 'text.secondary', fontFamily: 'monospace' }}>
            {bgColor}
          </Typography>
        </Box>
        {/* 快速色票 */}
        <Box sx={{ display: 'flex', gap: 0.75, flexWrap: 'wrap' }}>
          {presets.map(({ label, hex }) => (
            <Tooltip key={hex} title={label} placement="top">
              <Box
                onClick={() => setLight({ backgroundColor: hex })}
                sx={{
                  width: 24, height: 24, borderRadius: 1, cursor: 'pointer',
                  bgcolor: hex,
                  border: '2px solid',
                  borderColor: bgColor === hex ? 'secondary.main' : 'divider',
                  boxShadow: bgColor === hex ? '0 0 0 1px #f59e0b' : 'none',
                  transition: 'transform 0.1s',
                  '&:hover': { transform: 'scale(1.15)' },
                }}
              />
            </Tooltip>
          ))}
        </Box>
      </Box>

      {/* 燈光 */}
      <Box>
        <Typography sx={{ fontSize: '0.6rem', color: 'text.disabled', textTransform: 'uppercase', letterSpacing: '0.12em', fontWeight: 700, mb: 1 }}>
          場景燈光
        </Typography>

        <Box mb={2}>
          <Typography sx={{ fontSize: '0.7rem', color: 'text.secondary', mb: 0.5 }}>
            環境光強度 <Box component="span" sx={{ fontFamily: 'monospace', color: 'text.primary' }}>{light.ambientIntensity.toFixed(2)}</Box>
          </Typography>
          <Slider
            min={0} max={3} step={0.05}
            value={light.ambientIntensity}
            onChange={(_, v) => setLight({ ambientIntensity: v as number })}
          />
        </Box>

        <Box mb={2}>
          <Typography sx={{ fontSize: '0.7rem', color: 'text.secondary', mb: 0.5 }}>
            平行光強度 <Box component="span" sx={{ fontFamily: 'monospace', color: 'text.primary' }}>{light.directionalIntensity.toFixed(2)}</Box>
          </Typography>
          <Slider
            min={0} max={5} step={0.05}
            value={light.directionalIntensity}
            onChange={(_, v) => setLight({ directionalIntensity: v as number })}
          />
        </Box>
      </Box>
    </Box>
  )
}

// ─── PropertiesPanel ─────────────────────────────────────────────────────────

export default function PropertiesPanel() {
  const { objects, selectedId } = useSceneStore()
  const selected = objects.find((o) => o.id === selectedId)

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      {selected ? (
        <Box sx={{ flex: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column', minHeight: 0 }}>
          <ObjectProperties key={selected.id} obj={selected} />
        </Box>
      ) : (
        <SceneSettings />
      )}
    </Box>
  )
}
