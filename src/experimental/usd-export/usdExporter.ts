/**
 * ═══════════════════════════════════════════════════════════════════════════════
 * 【實驗性模組】usdExporter.ts
 *
 * 將 EasyUse AR Editor 場景轉換為 USDA（USD ASCII）格式純文字檔案。
 *
 * 移除方式（完全乾淨）：
 *   1. 刪除 src/experimental/ 整個資料夾
 *   2. 在 MenuBar.tsx 移除對應的 import 與選單項目
 *      （詳見 src/experimental/usd-export/README.md）
 *
 * 相依性：無外部套件，僅使用 TypeScript 與 src/types/scene.ts
 * ═══════════════════════════════════════════════════════════════════════════════
 */

import type { SceneObject, SceneLight } from '../../types/scene'
import { getAssetById } from '../../services/assetCatalog'

// ─── 輔助工具 ────────────────────────────────────────────────────────────────

/**
 * 將 hex 色碼轉為 USD color3f 元組字串，例如 "#ff0000" → "(1.0000, 0.0000, 0.0000)"
 */
function hexToUsdColor(hex: string): string {
  const clean = hex.startsWith('#') ? hex.slice(1) : hex
  if (clean.length !== 6) return '(1.0000, 1.0000, 1.0000)'
  const r = parseInt(clean.slice(0, 2), 16) / 255
  const g = parseInt(clean.slice(2, 4), 16) / 255
  const b = parseInt(clean.slice(4, 6), 16) / 255
  return `(${r.toFixed(4)}, ${g.toFixed(4)}, ${b.toFixed(4)})`
}

/**
 * 將物件名稱清理為合法的 USD Prim 名稱
 * USD 規則：只允許字母、數字、底線；不可以數字開頭
 *
 * 若名稱全為中文（清理後為空），會保留傳入的 fallback。
 */
function toUsdPrimName(name: string, fallback = 'Object'): string {
  // 1. 非 ASCII 字母/數字/底線 → '_'
  // 2. 合併連續底線
  // 3. 移除開頭/結尾底線（避免全中文名只剩 '_xxx' 後變成 '_A' 這類）
  let cleaned = name
    .replace(/[^a-zA-Z0-9_]/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_+/, '')
    .replace(/_+$/, '')

  // 4. 若開頭變成數字，補底線前綴
  if (/^[0-9]/.test(cleaned)) {
    cleaned = '_' + cleaned
  }

  return cleaned || fallback
}

/** 弧度轉度數 */
function toDeg(rad: number): number {
  return (rad * 180) / Math.PI
}

/** 四捨五入為固定小數位數 */
function fmt(n: number, decimals = 6): string {
  return n.toFixed(decimals)
}

// ─── 各幾何類型的 Prim 產生器 ────────────────────────────────────────────────

/**
 * 產生基本幾何體物件的 USD Xform + 幾何 Prim
 * 對應 UsdGeom：Cube / Sphere / Cylinder / Mesh（Plane）
 */
function buildPrimitivePrim(obj: SceneObject, indent: string): string {
  const i1 = indent
  const i2 = indent + '    '
  const i3 = indent + '        '

  const primName = toUsdPrimName(obj.name, obj.id)
  const [tx, ty, tz] = obj.position
  const [rx, ry, rz] = obj.rotation.map(toDeg)
  const [sx, sy, sz] = obj.scale

  // 取得 PBR 顏色（優先使用 materialProps.color，否則使用 obj.color）
  const matColor = obj.materialProps?.color
  const displayColor = hexToUsdColor(matColor ?? obj.color)

  const opacity = obj.materialProps?.opacity ?? 1.0
  const roughness = obj.materialProps?.roughness ?? 0.5
  const metalness = obj.materialProps?.metalness ?? 0.0
  const emissiveHex = obj.materialProps?.emissive ?? '#000000'
  const emissiveColor = hexToUsdColor(emissiveHex)
  const emissiveIntensity = obj.materialProps?.emissiveIntensity ?? 0.0

  const lines: string[] = []

  lines.push(`${i1}# Object: ${obj.name}  (id=${obj.id})`)
  lines.push(`${i1}def Xform "${primName}" (`)
  lines.push(`${i1})`)
  lines.push(`${i1}{`)
  lines.push(`${i2}# Transform`)
  lines.push(`${i2}double3 xformOp:translate = (${fmt(tx)}, ${fmt(ty)}, ${fmt(tz)})`)
  lines.push(`${i2}float3 xformOp:rotateXYZ = (${fmt(rx)}, ${fmt(ry)}, ${fmt(rz)})`)
  lines.push(`${i2}float3 xformOp:scale = (${fmt(sx)}, ${fmt(sy)}, ${fmt(sz)})`)
  lines.push(`${i2}uniform token[] xformOpOrder = ["xformOp:translate", "xformOp:rotateXYZ", "xformOp:scale"]`)
  lines.push(``)

  if (!obj.visible) {
    lines.push(`${i2}token visibility = "invisible"`)
  }

  lines.push(``)

  // 幾何體
  if (obj.geometry === 'box') {
    lines.push(`${i2}def Cube "Shape" ()`)
    lines.push(`${i2}{`)
    lines.push(`${i3}# Unit cube: side length = 2 (USD convention: size is full side length)`)
    lines.push(`${i3}double size = 2`)
    lines.push(`${i3}color3f[] primvars:displayColor = [${displayColor}]`)
    if (opacity < 1.0) {
      lines.push(`${i3}float[] primvars:displayOpacity = [${fmt(opacity, 4)}]`)
    }
    lines.push(`${i2}}`)

  } else if (obj.geometry === 'sphere') {
    lines.push(`${i2}def Sphere "Shape" ()`)
    lines.push(`${i2}{`)
    lines.push(`${i3}double radius = 1`)
    lines.push(`${i3}color3f[] primvars:displayColor = [${displayColor}]`)
    if (opacity < 1.0) {
      lines.push(`${i3}float[] primvars:displayOpacity = [${fmt(opacity, 4)}]`)
    }
    lines.push(`${i2}}`)

  } else if (obj.geometry === 'cylinder') {
    lines.push(`${i2}def Cylinder "Shape" ()`)
    lines.push(`${i2}{`)
    lines.push(`${i3}double radius = 1`)
    lines.push(`${i3}double height = 2`)
    lines.push(`${i3}token axis = "Y"`)
    lines.push(`${i3}color3f[] primvars:displayColor = [${displayColor}]`)
    if (opacity < 1.0) {
      lines.push(`${i3}float[] primvars:displayOpacity = [${fmt(opacity, 4)}]`)
    }
    lines.push(`${i2}}`)

  } else if (obj.geometry === 'plane') {
    // 1×1 平面（Y=0）→ 4 個頂點的 Quad Mesh
    lines.push(`${i2}def Mesh "Shape" ()`)
    lines.push(`${i2}{`)
    lines.push(`${i3}# Flat quad plane, 1×1 in XZ, normal pointing +Y`)
    lines.push(`${i3}point3f[] points = [(-1, 0, -1), (1, 0, -1), (1, 0, 1), (-1, 0, 1)]`)
    lines.push(`${i3}int[] faceVertexCounts = [4]`)
    lines.push(`${i3}int[] faceVertexIndices = [0, 1, 2, 3]`)
    lines.push(`${i3}normal3f[] normals = [(0, 1, 0), (0, 1, 0), (0, 1, 0), (0, 1, 0)] (`)
    lines.push(`${i3}    interpolation = "vertex"`)
    lines.push(`${i3})`)
    lines.push(`${i3}texCoord2f[] primvars:st = [(0, 0), (1, 0), (1, 1), (0, 1)] (`)
    lines.push(`${i3}    interpolation = "vertex"`)
    lines.push(`${i3})`)
    lines.push(`${i3}color3f[] primvars:displayColor = [${displayColor}]`)
    if (opacity < 1.0) {
      lines.push(`${i3}float[] primvars:displayOpacity = [${fmt(opacity, 4)}]`)
    }
    lines.push(`${i2}}`)
  }

  // Preview Surface（PBR 材質資訊，以 USD Preview Surface 格式記錄）
  lines.push(``)
  lines.push(`${i2}# PBR Material (UsdPreviewSurface - for reference)`)
  lines.push(`${i2}def Material "Material" ()`)
  lines.push(`${i2}{`)
  lines.push(`${i3}def Shader "PreviewSurface" ()`)
  lines.push(`${i3}{`)
  lines.push(`${i3}    uniform token info:id = "UsdPreviewSurface"`)
  lines.push(`${i3}    color3f inputs:diffuseColor = ${displayColor}`)
  lines.push(`${i3}    color3f inputs:emissiveColor = ${emissiveColor}`)
  lines.push(`${i3}    float inputs:emissiveIntensity = ${fmt(emissiveIntensity, 4)}`)
  lines.push(`${i3}    float inputs:roughness = ${fmt(roughness, 4)}`)
  lines.push(`${i3}    float inputs:metallic = ${fmt(metalness, 4)}`)
  lines.push(`${i3}    float inputs:opacity = ${fmt(opacity, 4)}`)
  lines.push(`${i3}}`)
  lines.push(`${i2}}`)

  lines.push(`${i1}}`)

  return lines.join('\n')
}

/**
 * 產生 GLB 素材物件的 USD Xform Prim。
 *
 * 使用 USD `references` arc 指向 GLB 檔案。
 * Omniverse / usdview / Blender 可透過此 arc 載入幾何與材質。
 *
 * 使用者需確保 GLB 檔案放置於 USDA 旁邊對應的相對路徑下，
 * 詳見匯出後生成的路徑備註。
 */
function buildAssetPrim(obj: SceneObject, indent: string): string {
  const i1 = indent
  const i2 = indent + '    '

  // 優先使用 assetId 作為 prim 名稱（英數字 ID 可直接使用），
  // 否則嘗試清理物件名稱，最後以 id 作 fallback。
  const primName = obj.assetId
    ? toUsdPrimName(obj.assetId, obj.id)
    : toUsdPrimName(obj.name, obj.id)

  const [tx, ty, tz] = obj.position
  const [rx, ry, rz] = obj.rotation.map(toDeg)
  const [sx, sy, sz] = obj.scale

  // 壓平為同層路徑（只取檔名），使用者只需把 USDA 與 GLB 放在同一資料夾即可。
  // 無法使用絕對路徑：這是瀏覽器端應用，無法得知使用者的本機存檔位置。
  const asset = obj.assetId ? getAssetById(obj.assetId) : undefined
  const glbFilename = asset
    ? asset.filePath.split('/').pop()!           // /assets/models/.../xxx.glb → xxx.glb
    : `${obj.assetId ?? 'unknown'}.glb`           // fallback
  const glbRelPath = `./${glbFilename}`

  const lines: string[] = []

  lines.push(`${i1}# Object: ${obj.name}  (id=${obj.id}, assetId=${obj.assetId ?? 'n/a'})`)
  lines.push(`${i1}# ★ 使用前請將以下 GLB 檔案複製到與此 USDA 相同的資料夾：`)
  lines.push(`${i1}#   來源（開發伺服器）: ${asset?.filePath ?? '（找不到素材）'}`)
  lines.push(`${i1}#   放置目標: <USDA 所在資料夾>/${glbFilename}`)
  // USD references arc — Omniverse / usdview 會嘗試載入此路徑的 GLB
  lines.push(`${i1}def Xform "${primName}" (`)
  lines.push(`${i1}    references = @${glbRelPath}@`)
  lines.push(`${i1})`)
  lines.push(`${i1}{`)
  lines.push(`${i2}# Transform（覆蓋 GLB 內建的根 Transform）`)
  lines.push(`${i2}double3 xformOp:translate = (${fmt(tx)}, ${fmt(ty)}, ${fmt(tz)})`)
  lines.push(`${i2}float3 xformOp:rotateXYZ = (${fmt(rx)}, ${fmt(ry)}, ${fmt(rz)})`)
  lines.push(`${i2}float3 xformOp:scale = (${fmt(sx)}, ${fmt(sy)}, ${fmt(sz)})`)
  lines.push(`${i2}uniform token[] xformOpOrder = ["xformOp:translate", "xformOp:rotateXYZ", "xformOp:scale"]`)

  if (!obj.visible) {
    lines.push(`${i2}token visibility = "invisible"`)
  }

  // 列出材質覆蓋（僅供參考，Omniverse 可在載入後手動套用）
  if (obj.materialOverrides && Object.keys(obj.materialOverrides).length > 0) {
    lines.push(``)
    lines.push(`${i2}# Material Overrides（僅備註）`)
    for (const [matName, props] of Object.entries(obj.materialOverrides)) {
      if (props.color) {
        lines.push(`${i2}# - ${matName}: color=${props.color}`)
      }
    }
  }

  lines.push(`${i1}}`)

  return lines.join('\n')
}

// ─── 場景燈光 ─────────────────────────────────────────────────────────────────

function buildLightsScope(light: SceneLight, indent: string): string {
  const i1 = indent
  const i2 = indent + '    '
  const [lx, ly, lz] = light.directionalPosition

  return [
    `${i1}def Scope "Lights" ()`,
    `${i1}{`,
    `${i2}# Directional Light (mapped from EUA SceneLight)`,
    `${i2}def DistantLight "DirectionalLight" ()`,
    `${i2}{`,
    `${i2}    float inputs:intensity = ${fmt(light.directionalIntensity, 4)}`,
    `${i2}    float3 xformOp:translate = (${fmt(lx)}, ${fmt(ly)}, ${fmt(lz)})`,
    `${i2}    uniform token[] xformOpOrder = ["xformOp:translate"]`,
    `${i2}}`,
    ``,
    `${i2}# Ambient Light (mapped as UsdLux DomeLight)`,
    `${i2}def DomeLight "AmbientLight" ()`,
    `${i2}{`,
    `${i2}    float inputs:intensity = ${fmt(light.ambientIntensity, 4)}`,
    `${i2}}`,
    `${i1}}`,
  ].join('\n')
}

// ─── 主要 USDA 內容產生器 ─────────────────────────────────────────────────────

/**
 * 將場景物件與燈光轉換為 USDA（USD ASCII）格式字串。
 *
 * @param objects   場景中的所有物件
 * @param light     場景燈光設定
 * @param sceneName 場景名稱（用於 doc 字串）
 * @returns 完整的 USDA 純文字內容
 */
export function buildUsdaContent(
  objects: SceneObject[],
  light: SceneLight,
  sceneName: string,
): string {
  const now = new Date().toISOString()

  // 粒子效果不納入 USD 匯出（USD 無對應的粒子系統格式）
  const exportableObjects = objects.filter((o) => o.source !== 'particle')

  const header = [
    `#usda 1.0`,
    `(`,
    `    doc = """`,
    `    Exported from EasyUse AR Editor (Experimental USD Export)`,
    `    Scene  : ${sceneName || 'Untitled'}`,
    `    Date   : ${now}`,
    `    Objects: ${exportableObjects.length} (${objects.filter(o => o.source === 'particle').length} particle(s) excluded)`,
    ``,
    `    NOTE: This is an experimental export.`,
    `    - Primitive geometries use USD built-in types (Cube/Sphere/Cylinder/Mesh)`,
    `    - GLB assets use USD 'references' arc with flat relative paths (./xxx.glb)`,
    `      Place all referenced GLB files in the SAME folder as this USDA file.`,
    `    - Animations and particle effects are NOT included`,
    `    """`,
    `    defaultPrim = "SceneRoot"`,
    `    upAxis = "Y"`,
    `    metersPerUnit = 1`,
    `)`,
    ``,
  ].join('\n')

  const lightsBlock = buildLightsScope(light, '')

  const objectsLines: string[] = []
  for (const obj of exportableObjects) {
    objectsLines.push('')
    if (obj.source === 'primitive') {
      objectsLines.push(buildPrimitivePrim(obj, '    '))
    } else if (obj.source === 'asset') {
      objectsLines.push(buildAssetPrim(obj, '    '))
    }
  }

  const sceneRoot = [
    `# ─── Scene Objects ──────────────────────────────────────────────────────────`,
    `def Xform "SceneRoot" ()`,
    `{`,
    objectsLines.join('\n'),
    `}`,
    ``,
  ].join('\n')

  return [
    header,
    `# ─── Lights ─────────────────────────────────────────────────────────────────`,
    lightsBlock,
    ``,
    sceneRoot,
  ].join('\n')
}

// ─── 下載觸發器 ───────────────────────────────────────────────────────────────

/** 觸發 Blob 下載 */
function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  setTimeout(() => URL.revokeObjectURL(url), 5000)
}

/**
 * 收集場景中所有 asset 物件需要的 GLB 資訊（去重）
 * 回傳陣列：{ filePath: 伺服器路徑, filename: 壓平後的檔名 }
 */
function collectGlbEntries(
  objects: SceneObject[],
): Array<{ serverPath: string; filename: string }> {
  const seen = new Set<string>()
  const result: Array<{ serverPath: string; filename: string }> = []

  for (const obj of objects) {
    if (obj.source !== 'asset' || !obj.assetId) continue
    const asset = getAssetById(obj.assetId)
    if (!asset) continue
    if (seen.has(asset.filePath)) continue
    seen.add(asset.filePath)
    result.push({
      serverPath: asset.filePath,                    // e.g. /assets/models/interior/chair/xxx.glb
      filename: asset.filePath.split('/').pop()!,    // e.g. xxx.glb
    })
  }

  return result
}

// ─── 公開 API ─────────────────────────────────────────────────────────────────

/**
 * 將場景打包為 .zip 並觸發下載。
 *
 * ZIP 內容：
 *   <sceneName>.usda    ← USD ASCII 場景描述
 *   xxx.glb             ← 所有被 references 引用的 GLB（壓平到根目錄）
 *
 * @throws {Error} 若場景中沒有可匯出的物件，或 GLB fetch 失敗
 */
export async function exportSceneAsUSDA(
  objects: SceneObject[],
  light: SceneLight,
  sceneName: string,
): Promise<void> {
  const exportable = objects.filter((o) => o.source !== 'particle')

  if (exportable.length === 0) {
    throw new Error('場景中沒有可匯出的物件（不含粒子效果）。\n請先新增幾何體或素材物件後再匯出。')
  }

  const { default: JSZip } = await import('jszip')
  const zip = new JSZip()

  const safeName = sceneName.replace(/[^\w\u4e00-\u9fff\-_ ]/g, '_') || 'scene'

  // 1. 加入 USDA 文字檔
  const usdaContent = buildUsdaContent(objects, light, sceneName)
  zip.file(`${safeName}.usda`, usdaContent)

  // 2. Fetch 所有被引用的 GLB 並加入 zip（壓平到根目錄，與 USDA 同層）
  const glbEntries = collectGlbEntries(exportable)

  await Promise.all(
    glbEntries.map(async ({ serverPath, filename }) => {
      const res = await fetch(serverPath)
      if (!res.ok) {
        throw new Error(`無法取得 GLB 檔案：${serverPath}（HTTP ${res.status}）`)
      }
      const buffer = await res.arrayBuffer()
      zip.file(filename, buffer)
    }),
  )

  // 3. 產生 zip blob 並下載
  const blob = await zip.generateAsync({
    type: 'blob',
    compression: 'DEFLATE',
    compressionOptions: { level: 6 },
  })

  triggerDownload(blob, `${safeName}.zip`)
}
