/**
 * MaterialEditor.tsx (MUI 版)
 */
import { useRef, useState, useCallback } from 'react'
import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import Slider from '@mui/material/Slider'
import TextField from '@mui/material/TextField'
import Paper from '@mui/material/Paper'
import Button from '@mui/material/Button'
import FormControlLabel from '@mui/material/FormControlLabel'
import Switch from '@mui/material/Switch'
import Collapse from '@mui/material/Collapse'
import ToggleButton from '@mui/material/ToggleButton'
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup'
import Chip from '@mui/material/Chip'
import type { SceneObject, MaterialProperties, MaterialMapType, TextureEntry } from '../../types/scene'
import { useMaterialStore } from '../../store/materialStore'
import { useSceneStore } from '../../store/sceneStore'

function clamp(v: number, min: number, max: number) { return Math.min(max, Math.max(min, v)) }

// ─── 滑桿 + 數值 ─────────────────────────────────────────────────────────────
function SliderInput({ label, value, min = 0, max = 1, step = 0.01, onChange }: {
  label: string; value: number; min?: number; max?: number; step?: number; onChange: (v: number) => void
}) {
  return (
    <Box mb={1.25}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.25 }}>
        <Typography sx={{ fontSize: '0.68rem', color: 'text.secondary' }}>{label}</Typography>
        <Typography sx={{ fontSize: '0.68rem', color: 'text.primary', fontFamily: 'monospace', minWidth: 36, textAlign: 'right' }}>
          {value.toFixed(step < 0.1 ? 2 : 1)}
        </Typography>
      </Box>
      <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
        <Slider min={min} max={max} step={step} value={value} onChange={(_, v) => onChange(v as number)} sx={{ flex: 1 }} />
        <TextField
          type="number" size="small"
          value={value}
          inputProps={{ min, max, step, style: { padding: '2px 6px', fontSize: '0.68rem', width: 52 } }}
          onChange={(e) => onChange(clamp(parseFloat(e.target.value) || 0, min, max))}
          sx={{ width: 64 }}
        />
      </Box>
    </Box>
  )
}

// ─── 顏色輸入 ────────────────────────────────────────────────────────────────
function ColorInput({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1.25 }}>
      <Typography sx={{ fontSize: '0.68rem', color: 'text.secondary', flex: 1 }}>{label}</Typography>
      <input type="color" value={value} onChange={(e) => onChange(e.target.value)}
        style={{ width: 28, height: 28, border: 'none', background: 'none', cursor: 'pointer', borderRadius: 4 }} />
      <Typography sx={{ fontSize: '0.65rem', color: 'text.secondary', fontFamily: 'monospace', minWidth: 52 }}>{value}</Typography>
    </Box>
  )
}

// ─── 渲染面選擇 ───────────────────────────────────────────────────────────────
function SideSelect({ value, onChange }: { value: 0 | 1 | 2; onChange: (v: 0 | 1 | 2) => void }) {
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1.25 }}>
      <Typography sx={{ fontSize: '0.68rem', color: 'text.secondary', flex: 1 }}>渲染面</Typography>
      <ToggleButtonGroup exclusive value={value} onChange={(_, v) => { if (v !== null) onChange(v) }} size="small">
        {[{ label: '正面', value: 0 }, { label: '背面', value: 1 }, { label: '雙面', value: 2 }].map((o) => (
          <ToggleButton key={o.value} value={o.value} sx={{ px: 1, py: 0.25, fontSize: '0.65rem' }}>{o.label}</ToggleButton>
        ))}
      </ToggleButtonGroup>
    </Box>
  )
}

// ─── 可摺疊區塊 ──────────────────────────────────────────────────────────────
function Section({ title, children, defaultOpen = true }: { title: string; children: React.ReactNode; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen)
  return (
    <Paper elevation={0} sx={{ mb: 0.75, border: '1px solid', borderColor: 'divider', overflow: 'hidden' }}>
      <Box
        onClick={() => setOpen((v) => !v)}
        sx={{
          display: 'flex', justifyContent: 'space-between', alignItems: 'center',
          px: 1.25, py: 0.75, bgcolor: '#1a1830', cursor: 'pointer',
          '&:hover': { bgcolor: '#211f3a' },
        }}
      >
        <Typography sx={{ fontSize: '0.7rem', fontWeight: 600, color: '#a99fd8' }}>{title}</Typography>
        <Typography sx={{ fontSize: '0.65rem', color: 'text.disabled' }}>{open ? '▲' : '▼'}</Typography>
      </Box>
      <Collapse in={open}>
        <Box sx={{ p: 1.25 }}>{children}</Box>
      </Collapse>
    </Paper>
  )
}

// ─── 貼圖輸入 ────────────────────────────────────────────────────────────────
const MAP_LABELS: Record<MaterialMapType, string> = {
  map: 'Albedo 顏色貼圖', normalMap: '法線貼圖', roughnessMap: '粗糙度貼圖',
  metalnessMap: '金屬度貼圖', aoMap: 'AO 貼圖', emissiveMap: '自發光貼圖',
  displacementMap: '位移貼圖', alphaMap: '透明貼圖',
}
const MAP_ORDER: MaterialMapType[] = ['map','normalMap','roughnessMap','metalnessMap','aoMap','emissiveMap','displacementMap','alphaMap']

function TextureInput({ mapType, entry, existingInGlb, onChange }: {
  mapType: MaterialMapType; entry?: TextureEntry | null; existingInGlb?: boolean; onChange: (entry: TextureEntry | null) => void
}) {
  const fileRef = useRef<HTMLInputElement>(null)
  const handleFile = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    onChange({ url: URL.createObjectURL(file), name: file.name })
    e.target.value = ''
  }, [onChange])
  const hasTexture = !!entry?.url

  return (
    <Paper elevation={0} sx={{ mb: 0.75, border: '1px solid', borderColor: 'divider', bgcolor: 'background.default', p: 1 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 0.5 }}>
        <Typography sx={{ fontSize: '0.65rem', color: 'text.secondary', flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {MAP_LABELS[mapType]}
        </Typography>
        {existingInGlb && !hasTexture && (
          <Typography sx={{ fontSize: '0.6rem', color: 'text.disabled', flexShrink: 0 }}>GLB 已含</Typography>
        )}
      </Box>
      {hasTexture ? (
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <Box component="img" src={entry!.url} alt={entry!.name}
            onError={(e) => { (e.target as HTMLImageElement).style.display = 'none' }}
            sx={{ width: 40, height: 40, objectFit: 'cover', borderRadius: 1, border: '1px solid', borderColor: 'divider', flexShrink: 0 }} />
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography sx={{ fontSize: '0.6rem', color: 'text.secondary', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {entry!.name}
            </Typography>
            <Button size="small" onClick={() => onChange(null)} sx={{ p: 0, fontSize: '0.6rem', color: 'error.main', minWidth: 0 }}>移除</Button>
          </Box>
          <Button size="small" onClick={() => fileRef.current?.click()} sx={{ fontSize: '0.6rem', color: 'secondary.main', minWidth: 0, flexShrink: 0 }}>換圖</Button>
        </Box>
      ) : (
        <Box
          onClick={() => fileRef.current?.click()}
          sx={{
            mt: 0.5, py: 1, border: '1px dashed', borderColor: 'divider',
            borderRadius: 1, cursor: 'pointer', textAlign: 'center',
            '&:hover': { borderColor: 'secondary.main', color: 'secondary.main' },
            transition: 'all 0.15s',
          }}
        >
          <Typography sx={{ fontSize: '0.65rem', color: 'text.disabled' }}>＋ 匯入貼圖</Typography>
        </Box>
      )}
      <input ref={fileRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={handleFile} />
    </Paper>
  )
}

// ─── 材質屬性完整編輯器 ───────────────────────────────────────────────────────
function MaterialPropsEditor({ props, baseColor, existingMaps, onChange }: {
  props: MaterialProperties; baseColor?: string; existingMaps?: Record<string, boolean>; onChange: (updated: MaterialProperties) => void
}) {
  const set = <K extends keyof MaterialProperties>(key: K, val: MaterialProperties[K]) => onChange({ ...props, [key]: val })
  const setMap = (mapType: MaterialMapType, entry: TextureEntry | null) => onChange({ ...props, maps: { ...props.maps, [mapType]: entry } })
  const color = props.color ?? baseColor ?? '#ffffff'
  const roughness = props.roughness ?? 0.5
  const metalness = props.metalness ?? 0
  const emissive = props.emissive ?? '#000000'
  const emissiveIntensity = props.emissiveIntensity ?? 1
  const opacity = props.opacity ?? 1
  const transparent = props.transparent ?? false
  const wireframe = props.wireframe ?? false
  const side = props.side ?? 0

  return (
    <Box>
      <Section title="⬡ PBR 基礎">
        <ColorInput label="基礎顏色" value={color} onChange={(v) => set('color', v)} />
        <SliderInput label="粗糙度 Roughness" value={roughness} onChange={(v) => set('roughness', v)} />
        <SliderInput label="金屬度 Metalness" value={metalness} onChange={(v) => set('metalness', v)} />
      </Section>
      <Section title="✦ 自發光" defaultOpen={false}>
        <ColorInput label="自發光顏色" value={emissive} onChange={(v) => set('emissive', v)} />
        <SliderInput label="自發光強度" value={emissiveIntensity} min={0} max={10} step={0.1} onChange={(v) => set('emissiveIntensity', v)} />
      </Section>
      <Section title="◈ 透明度" defaultOpen={false}>
        <SliderInput label="不透明度 Opacity" value={opacity} onChange={(v) => set('opacity', v)} />
        <FormControlLabel
          control={<Switch checked={transparent} onChange={(e) => set('transparent', e.target.checked)} size="small" />}
          label={<Typography sx={{ fontSize: '0.68rem', color: 'text.secondary' }}>啟用透明 Transparent</Typography>}
        />
      </Section>
      <Section title="⬜ 表面顯示" defaultOpen={false}>
        <SideSelect value={side as 0 | 1 | 2} onChange={(v) => set('side', v)} />
        <FormControlLabel
          control={<Switch checked={wireframe} onChange={(e) => set('wireframe', e.target.checked)} size="small" />}
          label={<Typography sx={{ fontSize: '0.68rem', color: 'text.secondary' }}>線框模式 Wireframe</Typography>}
        />
      </Section>
      <Section title="⚙ 進階參數" defaultOpen={false}>
        <SliderInput label="法線強度 X" value={props.normalScale?.[0] ?? 1} min={0} max={5} step={0.1} onChange={(v) => set('normalScale', [v, props.normalScale?.[1] ?? 1])} />
        <SliderInput label="法線強度 Y" value={props.normalScale?.[1] ?? 1} min={0} max={5} step={0.1} onChange={(v) => set('normalScale', [props.normalScale?.[0] ?? 1, v])} />
        <SliderInput label="AO 強度" value={props.aoMapIntensity ?? 1} min={0} max={5} step={0.1} onChange={(v) => set('aoMapIntensity', v)} />
        <SliderInput label="位移縮放 Scale" value={props.displacementScale ?? 1} min={-5} max={5} step={0.01} onChange={(v) => set('displacementScale', v)} />
        <SliderInput label="位移偏移 Bias" value={props.displacementBias ?? 0} min={-2} max={2} step={0.01} onChange={(v) => set('displacementBias', v)} />
      </Section>
      <Section title="🖼 紋理貼圖" defaultOpen={false}>
        {MAP_ORDER.map((mapType) => (
          <TextureInput key={mapType} mapType={mapType} entry={props.maps?.[mapType]} existingInGlb={existingMaps?.[mapType]} onChange={(e) => setMap(mapType, e)} />
        ))}
      </Section>
    </Box>
  )
}

// ─── GLB 多材質編輯器 ─────────────────────────────────────────────────────────
function GLBMaterialEditor({ obj }: { obj: SceneObject }) {
  const { updateObject } = useSceneStore()
  const { extractedMaterials } = useMaterialStore()
  const [activeIndex, setActiveIndex] = useState(0)
  const materials = extractedMaterials[obj.id] ?? []
  const getOverride = (matName: string): MaterialProperties => obj.materialOverrides?.[matName] ?? {}
  const setOverride = (matName: string, props: MaterialProperties) =>
    updateObject(obj.id, { materialOverrides: { ...obj.materialOverrides, [matName]: props } }, true)

  if (materials.length === 0) {
    return <Typography sx={{ fontSize: '0.72rem', color: 'text.disabled', textAlign: 'center', py: 3 }}>正在載入材質資訊…</Typography>
  }

  const activeMat = materials[activeIndex]
  return (
    <Box>
      {materials.length > 1 && (
        <Box mb={1.5}>
          <Typography sx={{ fontSize: '0.65rem', color: 'text.disabled', mb: 0.75 }}>材質列表（{materials.length} 個）</Typography>
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75 }}>
            {materials.map((m, i) => (
              <Chip
                key={m.materialName}
                label={m.materialName}
                size="small"
                onClick={() => setActiveIndex(i)}
                color={i === activeIndex ? 'secondary' : 'default'}
                variant={i === activeIndex ? 'filled' : 'outlined'}
                sx={{ fontSize: '0.65rem', height: 22, cursor: 'pointer' }}
              />
            ))}
          </Box>
        </Box>
      )}
      <Paper elevation={0} sx={{ mb: 1.5, px: 1.25, py: 1, bgcolor: '#0f0e20', border: '1px solid', borderColor: 'divider' }}>
        <Typography sx={{ fontSize: '0.65rem', color: 'text.secondary', lineHeight: 1.8 }}>
          材質名稱：<Box component="span" sx={{ color: '#a99fd8' }}>{activeMat.materialName}</Box><br />
          Mesh：<Box component="span" sx={{ color: '#a99fd8' }}>{activeMat.meshName}</Box><br />
          GLB 原始：Roughness {activeMat.roughness.toFixed(2)} / Metalness {activeMat.metalness.toFixed(2)}
        </Typography>
      </Paper>
      <MaterialPropsEditor
        props={getOverride(activeMat.materialName)} baseColor={activeMat.color}
        existingMaps={activeMat.existingMaps}
        onChange={(props) => setOverride(activeMat.materialName, props)}
      />
      {obj.materialOverrides?.[activeMat.materialName] && (
        <Button fullWidth variant="outlined" color="error" size="small" onClick={() => {
          const next = { ...obj.materialOverrides }
          delete next[activeMat.materialName]
          updateObject(obj.id, { materialOverrides: next }, true)
        }} sx={{ mt: 1, fontSize: '0.68rem', '&:hover': { bgcolor: 'rgba(248,113,113,0.08)' } }}>
          重設此材質覆蓋
        </Button>
      )}
    </Box>
  )
}

// ─── Primitive 材質編輯器 ─────────────────────────────────────────────────────
function PrimitiveMaterialEditor({ obj }: { obj: SceneObject }) {
  const { updateObject } = useSceneStore()
  return (
    <MaterialPropsEditor
      props={obj.materialProps ?? {}} baseColor={obj.color}
      onChange={(props) => updateObject(obj.id, { materialProps: props, color: props.color ?? obj.color }, true)}
    />
  )
}

// ─── 主要匯出 ─────────────────────────────────────────────────────────────────
export default function MaterialEditor({ obj }: { obj: SceneObject }) {
  return (
    <Box px={1.5} py={1.5}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1.5, pb: 1, borderBottom: '1px solid', borderColor: 'divider' }}>
        <Typography sx={{ fontSize: '0.72rem', fontWeight: 700, color: 'secondary.main' }}>◆ 材質編輯器</Typography>
        <Typography sx={{ fontSize: '0.65rem', color: 'text.disabled' }}>
          {obj.source === 'asset' ? 'GLB 材質' : '基本幾何體材質'}
        </Typography>
      </Box>
      {obj.source === 'asset' ? <GLBMaterialEditor obj={obj} /> : <PrimitiveMaterialEditor obj={obj} />}
    </Box>
  )
}
