/**
 * 粒子圖片生成腳本
 * 使用純 Node.js (zlib) 產生 PNG 格式的粒子貼圖
 * 執行: node scripts/generate-particle-images.mjs
 */
import { deflateSync } from 'zlib'
import { writeFileSync, mkdirSync } from 'fs'
import { join, dirname } from 'path'
import { fileURLToPath } from 'url'

const __dir = dirname(fileURLToPath(import.meta.url))
const OUT_DIR = join(__dir, '../public/assets/animation/particles_images')
const SIZE = 128

// ─── PNG 工具 ────────────────────────────────────────────────────────────────

const CRC_TABLE = (() => {
  const t = new Uint32Array(256)
  for (let n = 0; n < 256; n++) {
    let c = n
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    t[n] = c
  }
  return t
})()

function crc32(buf) {
  let c = 0xffffffff
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}

function mkChunk(type, data) {
  const typeBytes = Buffer.from(type, 'ascii')
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length)
  const crcBuf = Buffer.concat([typeBytes, data])
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(crcBuf))
  return Buffer.concat([len, typeBytes, data, crc])
}

function writePNG(pixelsFn, outPath) {
  // IHDR
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(SIZE, 0)   // width
  ihdr.writeUInt32BE(SIZE, 4)   // height
  ihdr[8]  = 8   // bit depth
  ihdr[9]  = 6   // color type: RGBA
  ihdr[10] = 0   // compression
  ihdr[11] = 0   // filter
  ihdr[12] = 0   // interlace

  // Scanlines (filter byte 0 + RGBA row data)
  const raw = Buffer.alloc(SIZE * (1 + SIZE * 4))
  for (let y = 0; y < SIZE; y++) {
    raw[y * (1 + SIZE * 4)] = 0  // filter = None
    for (let x = 0; x < SIZE; x++) {
      const nx = (x / (SIZE - 1)) * 2 - 1  // -1 to +1
      const ny = (y / (SIZE - 1)) * 2 - 1  // -1 to +1
      const [r, g, b, a] = pixelsFn(nx, ny)
      const off = y * (1 + SIZE * 4) + 1 + x * 4
      raw[off]     = Math.max(0, Math.min(255, Math.round(r * 255)))
      raw[off + 1] = Math.max(0, Math.min(255, Math.round(g * 255)))
      raw[off + 2] = Math.max(0, Math.min(255, Math.round(b * 255)))
      raw[off + 3] = Math.max(0, Math.min(255, Math.round(a * 255)))
    }
  }

  const idat = deflateSync(raw, { level: 9 })
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])
  writeFileSync(outPath, Buffer.concat([sig, mkChunk('IHDR', ihdr), mkChunk('IDAT', idat), mkChunk('IEND', Buffer.alloc(0))]))
  console.log('✓', outPath)
}

// ─── 數學工具 ─────────────────────────────────────────────────────────────────

const smooth = (t) => t * t * (3 - 2 * t)
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v))
const lerp = (a, b, t) => a + (b - a) * t

// 5 點星形 SDF（nx, ny 在 -1..+1 空間）
function starSDF(x, y, r, points, inner) {
  const angle = Math.atan2(y, x)
  const step = Math.PI / points
  const sector = Math.round(angle / step) * step
  const da = Math.abs(angle - sector)
  const rOuter = r
  const rInner = r * inner
  const dist = Math.sqrt(x * x + y * y)
  // 計算星形邊界距離
  const fa = ((angle % (Math.PI * 2 / points)) + Math.PI * 2) % (Math.PI * 2 / points)
  const halfStep = Math.PI / points
  const ka = ((fa + halfStep) % (Math.PI * 2 / points)) - halfStep
  const rb = lerp(rOuter, rInner, Math.abs(ka) / halfStep)
  return dist - rb
}

// 軟邊緣圓
function softCircle(x, y, r, soft = 0.15) {
  const d = Math.sqrt(x * x + y * y)
  return clamp(1 - (d - (r - soft)) / soft, 0, 1)
}

// ─── 像素函式 ─────────────────────────────────────────────────────────────────

// ---- CONFETTI ----

function confettiPaper(x, y) {
  // 彩色小矩形（傾斜 30°），多色
  const angle = Math.PI / 6
  const rx = x * Math.cos(angle) + y * Math.sin(angle)
  const ry = -x * Math.sin(angle) + y * Math.cos(angle)
  const inside = Math.abs(rx) < 0.35 && Math.abs(ry) < 0.55
  if (!inside) return [0, 0, 0, 0]
  // 彩條紋（依 ry 換色）
  const stripe = Math.floor((ry + 0.55) / 0.1825)
  const colors = [[1, 0.42, 0.42], [1, 0.85, 0.24], [0.42, 0.79, 0.47], [0.3, 0.59, 1], [1, 0.42, 1]]
  const c = colors[stripe % 5]
  return [...c, 1]
}

function confettiCircle(x, y) {
  // 圓點，漸層色
  const r = Math.sqrt(x * x + y * y)
  const a = softCircle(x, y, 0.85, 0.15)
  if (a <= 0) return [0, 0, 0, 0]
  // 彩虹環
  const hue = (Math.atan2(y, x) / (Math.PI * 2) + 1) % 1
  const c = hslToRgb(hue, 1, 0.6)
  return [...c, a]
}

function confettiStar(x, y) {
  // 彩色5角星
  const r = Math.sqrt(x * x + y * y)
  if (r > 1.05) return [0, 0, 0, 0]
  const sdf = starSDF(x, y, 0.85, 5, 0.45)
  const a = clamp(-sdf / 0.08 + 1, 0, 1)
  if (a <= 0) return [0, 0, 0, 0]
  const hue = (Math.atan2(y, x) / (Math.PI * 2) + 1) % 1
  const c = hslToRgb(hue, 1, 0.65)
  return [...c, a]
}

// ---- FIRE ----

function fireFlamePx(x, y) {
  // 火焰形狀：下圓上尖，暖色
  const r = Math.sqrt(x * x + y * y)
  // 火焰 SDF：圓底部 + 收縮上部
  const flameWidth = 0.65 * (1 - clamp((y + 0.2) / 1.2, 0, 1) * 0.9)
  const inside = Math.abs(x) < flameWidth && y > -0.75 && y < 0.85
  if (!inside) return [0, 0, 0, 0]
  // 距邊緣的軟化
  const dx = (flameWidth - Math.abs(x)) / flameWidth
  const dy = clamp((0.85 - y) / 0.3, 0, 1) * clamp((y + 0.75) / 0.3, 0, 1)
  const a = clamp(dx * dy, 0, 1)
  // 顏色：中心黃，外圍紅
  const t = clamp(Math.abs(x) / flameWidth, 0, 1)
  const r2 = lerp(1, 1, t)
  const g2 = lerp(0.95, 0.25, t)
  const b2 = lerp(0, 0, t)
  return [r2, g2, b2, a * a]
}

function fireSparkPx(x, y) {
  // 細長火花、中心亮白
  const r = Math.sqrt(x * x + y * y)
  const a = Math.exp(-r * r * 20) * 0.7 + Math.exp(-r * r * 5) * 0.3
  if (a < 0.01) return [0, 0, 0, 0]
  return [1, lerp(0.8, 0.3, r), 0, a]
}

function fireSmokePx(x, y) {
  // 模糊煙霧圓
  const r = Math.sqrt(x * x + y * y)
  const a = clamp(Math.exp(-r * r * 2.5) * 0.85, 0, 1)
  if (a < 0.01) return [0, 0, 0, 0]
  const g = lerp(0.4, 0.65, clamp(r, 0, 1))
  return [g, g, g, a]
}

// ---- SNOW ----

function snowFlakePx(x, y) {
  // 6 臂雪花
  const r = Math.sqrt(x * x + y * y)
  if (r > 1.0) return [0, 0, 0, 0]
  let a = 0
  for (let arm = 0; arm < 6; arm++) {
    const angle = (arm * Math.PI) / 3
    const ax = Math.cos(angle), ay = Math.sin(angle)
    const dot = x * ax + y * ay
    const px = x - dot * ax, py = y - dot * ay
    const dist = Math.sqrt(px * px + py * py)
    const onArm = dot > -0.05 && dot < 0.88 && dist < 0.07
    if (onArm) a = Math.max(a, 1 - dist / 0.07)
    // 小側枝
    for (let s of [0.3, 0.55]) {
      const tx = ax * s, ty = ay * s
      const bx = x - tx, by = y - ty
      const perp = [-ay, ax]
      const bd = Math.abs(bx * perp[0] + by * perp[1])
      const bal = bx * ax + by * ay
      if (Math.abs(bal) < 0.18 && bd < 0.06) a = Math.max(a, 1 - bd / 0.06)
    }
  }
  // 中心圓點
  a = Math.max(a, softCircle(x, y, 0.1, 0.05))
  return [0.92, 0.96, 1, a]
}

function snowCirclePx(x, y) {
  // 柔和白色圓點
  const a = softCircle(x, y, 0.8, 0.2)
  return [1, 1, 1, a]
}

function snowCrystalPx(x, y) {
  // 幾何六邊形晶體
  const r = Math.sqrt(x * x + y * y)
  // 六邊形 SDF
  const angle = Math.atan2(y, x)
  const snapped = Math.round(angle / (Math.PI / 3)) * (Math.PI / 3)
  const hexX = Math.cos(snapped) * 0.78
  const hexY = Math.sin(snapped) * 0.78
  const dist = Math.sqrt((x - hexX) * (x - hexX) + (y - hexY) * (y - hexY))
  let a = softCircle(x, y, 0.78, 0.06)
  // 角頂點
  for (let i = 0; i < 6; i++) {
    const ang = (i * Math.PI) / 3
    const vx = Math.cos(ang) * 0.78, vy = Math.sin(ang) * 0.78
    a = Math.max(a, softCircle(x - vx, y - vy, 0.12, 0.06))
  }
  // 六邊形輪廓（空心）
  const hexDist = Math.abs(r - 0.7)
  a = Math.max(a, clamp(1 - hexDist / 0.07, 0, 1))
  if (a <= 0) return [0, 0, 0, 0]
  return [0.85, 0.95, 1, a]
}

// ---- RAIN ----

function rainDropPx(x, y) {
  // 淚珠形 (細長)
  const elongY = y * 0.6   // 壓縮 y 使其橢圓
  const r = Math.sqrt(x * x + elongY * elongY)
  // 底部圓形，頂部收尖
  const tipEffect = clamp((y - 0.2) / 0.6, 0, 1)
  const a = softCircle(x, elongY, 0.7 - tipEffect * 0.25, 0.12)
  if (a <= 0) return [0, 0, 0, 0]
  const t = r
  return [0.66, 0.85, 1, a]
}

function rainLinePx(x, y) {
  // 細長直線（雨滴拉長效果）
  const a = clamp(1 - Math.abs(x) / 0.08, 0, 1) *
            clamp(1 - Math.abs(y) / 0.88, 0, 1)
  if (a <= 0) return [0, 0, 0, 0]
  return [0.75, 0.9, 1, Math.pow(a, 0.5)]
}

function rainCirclePx(x, y) {
  // 普通圓點
  const a = softCircle(x, y, 0.8, 0.2)
  return [0.65, 0.85, 1, a]
}

// ---- BUBBLE ----

function bubbleRingPx(x, y) {
  // 圓環（氣泡輪廓）
  const r = Math.sqrt(x * x + y * y)
  const ringA = clamp(1 - Math.abs(r - 0.72) / 0.1, 0, 1)
  if (ringA <= 0) return [0, 0, 0, 0]
  // 彩虹色環
  const hue = (Math.atan2(y, x) / (Math.PI * 2) + 1) % 1
  const c = hslToRgb(hue, 0.7, 0.75)
  return [...c, ringA]
}

function bubbleSolidPx(x, y) {
  // 實心漸層泡泡（中心白，外緣水藍）
  const r = Math.sqrt(x * x + y * y)
  const a = softCircle(x, y, 0.85, 0.15)
  if (a <= 0) return [0, 0, 0, 0]
  const t = clamp(r / 0.85, 0, 1)
  const rv = lerp(1, 0.65, t)
  const gv = lerp(1, 0.9, t)
  const bv = lerp(1, 1, t)
  return [rv, gv, bv, a * 0.85]
}

function bubbleSoftPx(x, y) {
  // 極柔和圓點
  const r = Math.sqrt(x * x + y * y)
  const a = Math.exp(-r * r * 2.8) * 0.9
  if (a < 0.02) return [0, 0, 0, 0]
  return [0.67, 0.94, 1, a]
}

// ---- SPARKLE ----

function sparkleStar4Px(x, y) {
  // 四角星形（十字+斜放）
  const r = Math.sqrt(x * x + y * y)
  if (r > 1.05) return [0, 0, 0, 0]
  // 主軸十字
  const a1 = clamp(1 - Math.abs(x) / 0.12, 0, 1) * clamp(1 - Math.abs(y) / 0.88, 0, 1)
  const a2 = clamp(1 - Math.abs(y) / 0.12, 0, 1) * clamp(1 - Math.abs(x) / 0.88, 0, 1)
  // 45° 小臂
  const rx = (x + y) / Math.SQRT2, ry = (y - x) / Math.SQRT2
  const a3 = clamp(1 - Math.abs(rx) / 0.09, 0, 1) * clamp(1 - Math.abs(ry) / 0.45, 0, 1)
  const a4 = clamp(1 - Math.abs(ry) / 0.09, 0, 1) * clamp(1 - Math.abs(rx) / 0.45, 0, 1)
  const a = Math.max(a1, a2, a3 * 0.6, a4 * 0.6)
  if (a <= 0) return [0, 0, 0, 0]
  // 顏色：中心白，向外帶金色
  const c = lerp(1, 0.9, r)
  return [1, lerp(1, 0.85, r), lerp(1, 0.2, r), a]
}

function sparkleDiamondPx(x, y) {
  // 菱形
  const d = Math.abs(x) + Math.abs(y)  // L1 範數
  const a = clamp(1 - (d - 0.7) / 0.12, 0, 1)
  if (a <= 0) return [0, 0, 0, 0]
  const t = d / 0.7
  return [1, lerp(1, 0.75, t), lerp(1, 0.1, t), a]
}

function sparkleCrossPx(x, y) {
  // 瘦長 + 號
  const ax = clamp(1 - Math.abs(x) / 0.1, 0, 1) * clamp(1 - Math.abs(y) / 0.9, 0, 1)
  const ay = clamp(1 - Math.abs(y) / 0.1, 0, 1) * clamp(1 - Math.abs(x) / 0.9, 0, 1)
  const a = Math.max(ax, ay)
  if (a <= 0) return [0, 0, 0, 0]
  const r2 = Math.sqrt(x * x + y * y)
  return [1, 1, lerp(0.6, 0, r2), a]
}

// ─── 輔助：HSL → RGB ──────────────────────────────────────────────────────────

function hslToRgb(h, s, l) {
  const c = (1 - Math.abs(2 * l - 1)) * s
  const x = c * (1 - Math.abs((h * 6) % 2 - 1))
  const m = l - c / 2
  let r = 0, g = 0, b = 0
  if      (h < 1/6) { r = c; g = x }
  else if (h < 2/6) { r = x; g = c }
  else if (h < 3/6) { g = c; b = x }
  else if (h < 4/6) { g = x; b = c }
  else if (h < 5/6) { r = x; b = c }
  else              { r = c; b = x }
  return [r + m, g + m, b + m]
}

// ─── 產生所有圖片 ──────────────────────────────────────────────────────────────

mkdirSync(OUT_DIR, { recursive: true })

const images = [
  ['confetti_paper',    confettiPaper],
  ['confetti_circle',   confettiCircle],
  ['confetti_star',     confettiStar],
  ['fire_flame',        fireFlamePx],
  ['fire_spark',        fireSparkPx],
  ['fire_smoke',        fireSmokePx],
  ['snow_flake',        snowFlakePx],
  ['snow_circle',       snowCirclePx],
  ['snow_crystal',      snowCrystalPx],
  ['rain_drop',         rainDropPx],
  ['rain_line',         rainLinePx],
  ['rain_circle',       rainCirclePx],
  ['bubble_ring',       bubbleRingPx],
  ['bubble_solid',      bubbleSolidPx],
  ['bubble_soft',       bubbleSoftPx],
  ['sparkle_star',      sparkleStar4Px],
  ['sparkle_diamond',   sparkleDiamondPx],
  ['sparkle_cross',     sparkleCrossPx],
]

for (const [name, fn] of images) {
  writePNG(fn, join(OUT_DIR, `${name}.png`))
}

console.log(`\n🎉 已生成 ${images.length} 張粒子圖片到 ${OUT_DIR}`)
