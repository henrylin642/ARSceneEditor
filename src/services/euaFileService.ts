import type { EUAFile, EUAMeta, EUAScene, EUAMessage } from '../types/eua'
import { APP_VERSION, AUTOSAVE_KEY_PREFIX, EUA_LIMITS } from '../types/eua'
import type { SceneObject, SceneLight } from '../types/scene'
import type { ChatMessage } from '../types/agent'

// ─── 驗證 ─────────────────────────────────────────────────────────────────────

export type ValidationResult =
  | { ok: true }
  | { ok: false; reason: string }

export function validateEUAFile(file: EUAFile): ValidationResult {
  if (file.scene.objects.length > EUA_LIMITS.MAX_OBJECTS) {
    return { ok: false, reason: `場景物件數量超過上限（${EUA_LIMITS.MAX_OBJECTS} 個）` }
  }
  const totalSize = file.assets.reduce((sum, a) => sum + a.originalSize, 0)
  if (totalSize > EUA_LIMITS.MAX_TOTAL_ASSET_SIZE) {
    const mb = (totalSize / 1024 / 1024).toFixed(1)
    return { ok: false, reason: `Asset 總大小 ${mb} MB 超過限制（500 MB）` }
  }
  return { ok: true }
}

// ─── 組建 EUAFile ─────────────────────────────────────────────────────────────

export function buildEUAFile(params: {
  sceneName: string
  objects: SceneObject[]
  light: SceneLight
  messages: ChatMessage[]
  createdAt?: string
}): EUAFile {
  const now = new Date().toISOString()
  const meta: EUAMeta = {
    version: APP_VERSION,
    appName: 'EasyUse AR Editor',
    createdAt: params.createdAt ?? now,
    updatedAt: now,
    sceneName: params.sceneName || '未命名場景',
  }
  const scene: EUAScene = { objects: params.objects, light: params.light }
  const conversation: EUAMessage[] = params.messages.map((m) => ({
    role: m.role === 'assistant' ? 'model' : m.role as 'user' | 'model',
    content: m.content,
    timestamp:
      m.timestamp instanceof Date
        ? m.timestamp.toISOString()
        : String(m.timestamp),
  }))
  return { meta, scene, assets: [], conversation }
}

// ─── 下載 .eua ────────────────────────────────────────────────────────────────

export function downloadEUAFile(file: EUAFile): void {
  const json = JSON.stringify(file, null, 2)
  const blob = new Blob([json], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  const safeName = (file.meta.sceneName || '未命名場景').replace(/[^\w\u4e00-\u9fff\-_ ]/g, '_')
  a.href = url
  a.download = `${safeName}.eua`
  a.click()
  URL.revokeObjectURL(url)
}

// ─── 開啟並解析 .eua ──────────────────────────────────────────────────────────

export function parseEUAFile(jsonText: string): { file: EUAFile; migrated: boolean } | null {
  try {
    const raw = JSON.parse(jsonText) as EUAFile
    const { file, migrated } = migrateIfNeeded(raw)
    return { file, migrated }
  } catch {
    return null
  }
}

/** 觸發 <input type="file"> 讓用戶選取 .eua 檔案，回傳解析後的結果 */
export function openEUAFilePicker(): Promise<{ file: EUAFile; migrated: boolean } | null> {
  return new Promise((resolve) => {
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = '.eua,application/json'
    input.onchange = async () => {
      const f = input.files?.[0]
      if (!f) { resolve(null); return }
      const text = await f.text()
      resolve(parseEUAFile(text))
    }
    input.oncancel = () => resolve(null)
    input.click()
  })
}

// ─── Migration ────────────────────────────────────────────────────────────────

interface Migrator {
  fromMajor: string
  toMajor: string
  migrate: (old: unknown) => EUAFile
}

const migrators: Migrator[] = [
  // 未來版本在此新增
  // { fromMajor: '1', toMajor: '2', migrate: migrateV1toV2 },
]

function parseMajor(version: string): number {
  return parseInt(version?.split('.')?.[0] ?? '0', 10)
}

function migrateIfNeeded(raw: EUAFile): { file: EUAFile; migrated: boolean } {
  const fileMajor = parseMajor(raw?.meta?.version ?? '0')
  const appMajor = parseMajor(APP_VERSION)

  if (fileMajor === appMajor) return { file: raw, migrated: false }

  // 嘗試依序套用 migrator
  let current: unknown = raw
  let anyMigrated = false
  for (const m of migrators) {
    if (parseInt(m.fromMajor) === fileMajor) {
      current = m.migrate(current)
      anyMigrated = true
    }
  }
  return { file: current as EUAFile, migrated: anyMigrated }
}

// ─── 自動儲存（localStorage）─────────────────────────────────────────────────

export function autoSaveToLocalStorage(file: EUAFile): void {
  const key = `${AUTOSAVE_KEY_PREFIX}${file.meta.sceneName}`
  localStorage.setItem(key, JSON.stringify(file))
}

export function loadAutoSave(sceneName: string): EUAFile | null {
  try {
    const raw = localStorage.getItem(`${AUTOSAVE_KEY_PREFIX}${sceneName}`)
    if (!raw) return null
    return JSON.parse(raw) as EUAFile
  } catch {
    return null
  }
}

export function clearAutoSave(sceneName: string): void {
  localStorage.removeItem(`${AUTOSAVE_KEY_PREFIX}${sceneName}`)
}

/** 掃描 localStorage，找出所有自動儲存的場景 */
export function findAllAutoSaves(): Array<{ key: string; sceneName: string; updatedAt: string }> {
  const results: Array<{ key: string; sceneName: string; updatedAt: string }> = []
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i)
    if (!key?.startsWith(AUTOSAVE_KEY_PREFIX)) continue
    try {
      const raw = localStorage.getItem(key)
      if (!raw) continue
      const f = JSON.parse(raw) as EUAFile
      results.push({ key, sceneName: f.meta.sceneName, updatedAt: f.meta.updatedAt })
    } catch {
      // 略過損壞的資料
    }
  }
  return results
}
