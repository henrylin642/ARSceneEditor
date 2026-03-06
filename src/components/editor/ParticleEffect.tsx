import { useRef, useEffect, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { loadAnimationIndex } from '../../services/animationCatalog'
import type { ParticleParams } from '../../types/scene'

// ─── Types ────────────────────────────────────────────────────────────────────

interface Vec3Range {
  min: number
  max: number
}

interface ParticleTemplateData {
  id: string
  type: 'particle_effect'
  emitter: {
    shape: 'sphere' | 'box' | 'circle'
    radius?: number
    size?: { x: number; y: number; z: number }
    position: { x: number; y: number; z: number }
    rate: number
    burst: boolean
  }
  particle: {
    lifetime: { min: number; max: number }
    startSize: { min: number; max: number }
    startColors: string[]
    endColors?: string[]
    startOpacity: number
    endOpacity: number
    velocity: { x: Vec3Range; y: Vec3Range; z: Vec3Range }
    turbulence?: number
    billboard?: boolean
    shape?: string
  }
  settings: {
    maxParticles: number
    loop: boolean
    autoPlay: boolean
    gravity?: { x: number; y: number; z: number }
    blendMode?: 'normal' | 'additive'
  }
}

interface ParticleImageEntry {
  file: string
  label: string
}
interface ParticleImagesIndex {
  images: Record<string, ParticleImageEntry[]>
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function rand(min: number, max: number): number {
  return min + Math.random() * (max - min)
}

function hexToRgb(hex: string): [number, number, number] {
  const r = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex)
  return r
    ? [parseInt(r[1], 16) / 255, parseInt(r[2], 16) / 255, parseInt(r[3], 16) / 255]
    : [1, 1, 1]
}

function pickColor(colors: string[]): [number, number, number] {
  return hexToRgb(colors[Math.floor(Math.random() * colors.length)])
}

function spawnPosition(
  emitter: ParticleTemplateData['emitter'],
): [number, number, number] {
  const ox = emitter.position.x
  const oy = emitter.position.y
  const oz = emitter.position.z

  if (emitter.shape === 'sphere') {
    const r = emitter.radius ?? 0.5
    const theta = Math.random() * Math.PI * 2
    const phi   = Math.acos(2 * Math.random() - 1)
    return [
      ox + r * Math.sin(phi) * Math.cos(theta),
      oy + r * Math.sin(phi) * Math.sin(theta),
      oz + r * Math.cos(phi),
    ]
  }
  if (emitter.shape === 'circle') {
    const r = emitter.radius ?? 0.3
    const theta = Math.random() * Math.PI * 2
    const rr = Math.sqrt(Math.random()) * r
    return [ox + rr * Math.cos(theta), oy, oz + rr * Math.sin(theta)]
  }
  // box
  const s = emitter.size ?? { x: 1, y: 1, z: 1 }
  return [
    ox + (Math.random() - 0.5) * s.x,
    oy + (Math.random() - 0.5) * s.y,
    oz + (Math.random() - 0.5) * s.z,
  ]
}

// ─── Texture 工具 ─────────────────────────────────────────────────────────────

/**
 * 由5個色票建立放射狀漸層 Canvas Texture
 * colors: [中心色, 25%, 50%, 75%, 外緣色]，外緣強制收斂至透明
 */
function createGradientTexture(
  colors: [string, string, string, string, string],
): THREE.CanvasTexture {
  const size = 128
  const canvas = document.createElement('canvas')
  canvas.width  = size
  canvas.height = size
  const ctx = canvas.getContext('2d')!

  ctx.clearRect(0, 0, size, size)

  const cx = size / 2
  const gradient = ctx.createRadialGradient(cx, cx, 0, cx, cx, cx)
  const stops = [0, 0.25, 0.5, 0.75, 0.88]
  colors.forEach((color, i) => {
    gradient.addColorStop(stops[i], color)
  })
  gradient.addColorStop(1.0, 'rgba(0,0,0,0)')

  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, size, size)

  const tex = new THREE.CanvasTexture(canvas)
  tex.premultiplyAlpha = false
  return tex
}

// ─── Particle System State ────────────────────────────────────────────────────

const MAX_DEFAULT = 300

interface ParticleState {
  px: Float32Array; py: Float32Array; pz: Float32Array
  vx: Float32Array; vy: Float32Array; vz: Float32Array
  cr: Float32Array; cg: Float32Array; cb: Float32Array  // start color
  er: Float32Array; eg: Float32Array; eb: Float32Array  // end color
  life: Float32Array
  maxLife: Float32Array
  startOpacity: Float32Array
  alive: Uint8Array
  count: number
}

function createParticleState(max: number): ParticleState {
  return {
    px: new Float32Array(max), py: new Float32Array(max), pz: new Float32Array(max),
    vx: new Float32Array(max), vy: new Float32Array(max), vz: new Float32Array(max),
    cr: new Float32Array(max), cg: new Float32Array(max), cb: new Float32Array(max),
    er: new Float32Array(max), eg: new Float32Array(max), eb: new Float32Array(max),
    life: new Float32Array(max),
    maxLife: new Float32Array(max),
    startOpacity: new Float32Array(max),
    alive: new Uint8Array(max),
    count: max,
  }
}

function spawnParticle(s: ParticleState, i: number, tmpl: ParticleTemplateData): void {
  const [px, py, pz] = spawnPosition(tmpl.emitter)
  s.px[i] = px; s.py[i] = py; s.pz[i] = pz

  s.vx[i] = rand(tmpl.particle.velocity.x.min, tmpl.particle.velocity.x.max)
  s.vy[i] = rand(tmpl.particle.velocity.y.min, tmpl.particle.velocity.y.max)
  s.vz[i] = rand(tmpl.particle.velocity.z.min, tmpl.particle.velocity.z.max)

  const ml = rand(tmpl.particle.lifetime.min, tmpl.particle.lifetime.max)
  s.life[i] = ml
  s.maxLife[i] = ml

  const sc = pickColor(tmpl.particle.startColors)
  s.cr[i] = sc[0]; s.cg[i] = sc[1]; s.cb[i] = sc[2]

  const ec = tmpl.particle.endColors ? pickColor(tmpl.particle.endColors) : sc
  s.er[i] = ec[0]; s.eg[i] = ec[1]; s.eb[i] = ec[2]

  s.startOpacity[i] = tmpl.particle.startOpacity
  s.alive[i] = 1
}

// ─── Component ────────────────────────────────────────────────────────────────

export default function ParticleEffect({ templateId, particleParams }: { templateId: string; particleParams?: ParticleParams }) {
  const pointsRef = useRef<THREE.Points>(null)
  const matRef    = useRef<THREE.PointsMaterial>(null)
  const geoRef    = useRef<THREE.BufferGeometry>(null)
  const tmplRef   = useRef<ParticleTemplateData | null>(null)
  const stateRef  = useRef<ParticleState>(createParticleState(MAX_DEFAULT))
  const spawnAccRef = useRef(0)
  const particleParamsRef = useRef(particleParams)
  particleParamsRef.current = particleParams

  // ─── Geometry buffers (allocated once, reused) ────────────────────────────
  const posAttr   = useRef(new THREE.BufferAttribute(new Float32Array(MAX_DEFAULT * 3), 3))
  // 4 分量 (RGBA)：R/G/B = 粒子顏色，A = 粒子不透明度
  // Three.js 偵測 itemSize=4 時啟用 USE_COLOR_ALPHA，使材質在透明畫布（AR 模式）上正確 alpha 混合
  const colorAttr = useRef(new THREE.BufferAttribute(new Float32Array(MAX_DEFAULT * 4), 4))

  // ─── Active texture state：PNG 優先 > 漸層 > null ──────────────────────────
  const [activeTex, setActiveTex] = useState<THREE.Texture | null>(null)
  // ─── Blend mode state：模板非同步載入後觸發 re-render 更新 blending ─────────
  const [blendMode, setBlendMode] = useState<'normal' | 'additive'>('normal')

  // 序列化漸層 key（deps 比較用）
  const gradKey = particleParams?.gradientColors?.join(',') ?? ''
  const imgIdx  = particleParams?.particleImageIndex ?? -1

  // ─── 漸層 Texture Effect ──────────────────────────────────────────────────
  useEffect(() => {
    if (imgIdx >= 0) return      // PNG 優先
    const gc = particleParamsRef.current?.gradientColors
    if (!gc || gc.length !== 5) {
      setActiveTex(null)
      return
    }
    const tex = createGradientTexture(gc as [string,string,string,string,string])
    setActiveTex(tex)
    return () => { tex.dispose() }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gradKey, imgIdx])

  // ─── PNG Texture Effect ───────────────────────────────────────────────────
  useEffect(() => {
    if (imgIdx < 0) {
      const gc = particleParamsRef.current?.gradientColors
      if (!gc || gc.length !== 5) setActiveTex(null)
      return
    }
    let disposed = false
    let loadedTex: THREE.Texture | null = null

    fetch('/assets/animation/particles_images/index.json')
      .then((r) => r.json() as Promise<ParticleImagesIndex>)
      .then((idx) => {
        if (disposed) return
        const list = idx.images[templateId]
        if (!list || imgIdx >= list.length) return
        const loader = new THREE.TextureLoader()
        loader.load(
          list[imgIdx].file,
          (tex) => {
            if (disposed) { tex.dispose(); return }
            tex.premultiplyAlpha = false
            loadedTex = tex
            setActiveTex(tex)
          },
          undefined,
          (err) => console.warn('[ParticleEffect] 圖片載入失敗', err),
        )
      })
      .catch(console.error)

    return () => {
      disposed = true
      loadedTex?.dispose()
      setActiveTex(null)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [templateId, imgIdx])

  // ─── Material map 同步（imperatively） ───────────────────────────────────
  useEffect(() => {
    const mat = matRef.current
    if (!mat) return
    mat.map = activeTex
    mat.alphaTest = activeTex ? 0.005 : 0
    mat.needsUpdate = true
  }, [activeTex])

  // ─── Attach buffer attributes imperatively（只做一次，避免 JSX re-render 重新上傳 GPU buffer）
  useEffect(() => {
    const geo = geoRef.current
    if (!geo) return
    geo.setAttribute('position', posAttr.current)
    geo.setAttribute('color',    colorAttr.current)
  }, [])

  // ─── Load template ────────────────────────────────────────────────────────
  useEffect(() => {
    tmplRef.current = null
    spawnAccRef.current = 0

    loadAnimationIndex()
      .then((idx) => {
        const entry = idx.animations.find((a) => a.id === templateId)
        if (!entry) return null
        return fetch(entry.file).then((r) => r.json())
      })
      .then((data) => {
        if (!data) return
        const tmpl = data as ParticleTemplateData
        tmplRef.current = tmpl
        // 觸發 re-render 以更新 blending 模式
        setBlendMode(tmpl.settings.blendMode ?? 'normal')

        // Re-allocate if needed
        const max = tmpl.settings.maxParticles ?? MAX_DEFAULT
        if (max !== stateRef.current.count) {
          stateRef.current = createParticleState(max)
          posAttr.current   = new THREE.BufferAttribute(new Float32Array(max * 3), 3)
          colorAttr.current = new THREE.BufferAttribute(new Float32Array(max * 4), 4)
          // 重新綁定到 geometry（imperatively，避免 JSX 重渲染）
          const geo = geoRef.current ?? pointsRef.current?.geometry
          if (geo) {
            geo.setAttribute('position', posAttr.current)
            geo.setAttribute('color',    colorAttr.current)
          }
        }
      })
      .catch(console.error)
  }, [templateId])

  // ─── Per-frame simulation ─────────────────────────────────────────────────
  useFrame((_, delta) => {
    const tmpl = tmplRef.current
    if (!tmpl || !pointsRef.current) return

    const s   = stateRef.current
    const n   = s.count
    const pp  = particleParamsRef.current
    const gx  = tmpl.settings.gravity?.x ?? 0
    const gy  = pp?.gravityY !== undefined ? pp.gravityY : (tmpl.settings.gravity?.y ?? 0)
    const gz  = tmpl.settings.gravity?.z ?? 0
    const turb = tmpl.particle.turbulence ?? 0

    // 1. Update alive particles
    for (let i = 0; i < n; i++) {
      if (!s.alive[i]) continue

      s.life[i] -= delta
      if (s.life[i] <= 0) {
        s.alive[i] = 0
        continue
      }

      // Move
      s.vx[i] += (gx + (Math.random() - 0.5) * turb * 2) * delta
      s.vy[i] += (gy + (Math.random() - 0.5) * turb * 2) * delta
      s.vz[i] += (gz + (Math.random() - 0.5) * turb * 2) * delta

      s.px[i] += s.vx[i] * delta
      s.py[i] += s.vy[i] * delta
      s.pz[i] += s.vz[i] * delta
    }

    // 2. Spawn new particles
    const spawnRate = tmpl.emitter.rate * (particleParamsRef.current?.rateMultiplier ?? 1)
    spawnAccRef.current += spawnRate * delta
    const toSpawn = Math.floor(spawnAccRef.current)
    spawnAccRef.current -= toSpawn

    let spawned = 0
    if (toSpawn > 0) {
      for (let i = 0; i < n && spawned < toSpawn; i++) {
        if (!s.alive[i]) {
          spawnParticle(s, i, tmpl)
          spawned++
        }
      }
    }

    // 3. Write to GPU buffers
    const posArr   = posAttr.current.array   as Float32Array
    const colorArr = colorAttr.current.array as Float32Array

    const endOpacity = tmpl.particle.endOpacity
    // 有 map（漸層或圖片）時，texture 提供色彩，vertex color 僅提供白色底色與 alpha
    const grayscaleMode = matRef.current?.map != null

    for (let i = 0; i < n; i++) {
      if (s.alive[i]) {
        const t = 1 - s.life[i] / s.maxLife[i]  // 0 = just born, 1 = dying
        posArr[i * 3]     = s.px[i]
        posArr[i * 3 + 1] = s.py[i]
        posArr[i * 3 + 2] = s.pz[i]

        // opacity 作為 vertex alpha（第 4 分量），讓 AR 透明畫布也能正確 alpha 混合
        const opacity = s.startOpacity[i] + (endOpacity - s.startOpacity[i]) * t
        if (grayscaleMode) {
          // texture 提供顏色，vertex RGB = 白色，vertex A = opacity
          colorArr[i * 4]     = 1.0
          colorArr[i * 4 + 1] = 1.0
          colorArr[i * 4 + 2] = 1.0
          colorArr[i * 4 + 3] = opacity
        } else {
          // vertex RGB = 純粒子色，vertex A = opacity（不再預乘，由 GPU 混合處理）
          colorArr[i * 4]     = s.cr[i] + (s.er[i] - s.cr[i]) * t
          colorArr[i * 4 + 1] = s.cg[i] + (s.eg[i] - s.cg[i]) * t
          colorArr[i * 4 + 2] = s.cb[i] + (s.eb[i] - s.cb[i]) * t
          colorArr[i * 4 + 3] = opacity
        }
      } else {
        // Hide dead particles (move far away)，alpha=0 確保即使位置有誤也不可見
        posArr[i * 3]     = 1e6
        posArr[i * 3 + 1] = 1e6
        posArr[i * 3 + 2] = 1e6
        colorArr[i * 4 + 3] = 0
      }
    }

    posAttr.current.needsUpdate   = true
    colorAttr.current.needsUpdate = true
  })

  // blendMode 透過 useState 更新，確保模板非同步載入後能正確觸發 re-render
  const blending = blendMode === 'additive' ? THREE.AdditiveBlending : THREE.NormalBlending

  return (
    <points ref={pointsRef}>
      {/* ref 掛在 geometry 上，buffer attribute 在 useEffect 中 imperatively 設定 */}
      <bufferGeometry ref={geoRef} />
      <pointsMaterial
        ref={matRef}
        size={0.06 * (particleParams?.sizeMultiplier ?? 1)}
        vertexColors
        transparent
        depthWrite={false}
        blending={blending}
        sizeAttenuation
        alphaTest={activeTex ? 0.005 : 0}
      />
    </points>
  )
}
