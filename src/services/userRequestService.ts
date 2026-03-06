/**
 * userRequestService.ts
 *
 * 用戶需求記錄服務
 *
 * 當用戶提出的 3D 素材需求在素材庫中找不到對應物件時，
 * 此服務負責將需求記錄至 localStorage，方便匯出成 JSON 供素材庫擴充參考。
 */

const STORAGE_KEY = 'euaUserRequirements'

// ─── 型別定義 ─────────────────────────────────────────────────────────────────

/** 單筆用戶未滿足需求 */
export interface UserRequirement {
  /** 唯一 ID（timestamp-based） */
  id: string
  /** 用戶輸入的原始關鍵詞，例如「沙發」、「電視機」 */
  keyword: string
  /** 推測的物件分類，例如「家具」、「電器」 */
  inferredCategory: string
  /** 原始用戶訊息（完整句子） */
  originalMessage: string
  /** 記錄時間（ISO 8601） */
  timestamp: string
  /** 狀態：pending = 尚未有對應素材；resolved = 已新增對應素材 */
  status: 'pending' | 'resolved'
  /** 出現次數（相同 keyword 被請求多次時遞增） */
  count: number
}

/** localStorage 儲存結構 */
interface RequirementsStore {
  version: number
  requirements: UserRequirement[]
}

// ─── 內部輔助 ─────────────────────────────────────────────────────────────────

function loadStore(): RequirementsStore {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) return JSON.parse(raw) as RequirementsStore
  } catch {
    // 損壞資料 → 重置
  }
  return { version: 1, requirements: [] }
}

function saveStore(store: RequirementsStore): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(store))
}

// ─── 公開 API ─────────────────────────────────────────────────────────────────

/**
 * 記錄一筆未被滿足的素材需求。
 * 若相同 keyword 已存在，則只遞增計數，不重複新增。
 *
 * @returns 最終的需求記錄（新增或已存在的）
 */
export function recordRequirement(
  keyword: string,
  originalMessage: string,
  inferredCategory = '未分類'
): UserRequirement {
  const store = loadStore()
  const normalized = keyword.trim().toLowerCase()

  // 查找是否已存在相同 keyword
  const existing = store.requirements.find(
    (r) => r.keyword.toLowerCase() === normalized && r.status === 'pending'
  )

  if (existing) {
    existing.count += 1
    existing.timestamp = new Date().toISOString()
    saveStore(store)
    return existing
  }

  const newReq: UserRequirement = {
    id: `req_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    keyword: keyword.trim(),
    inferredCategory,
    originalMessage,
    timestamp: new Date().toISOString(),
    status: 'pending',
    count: 1,
  }

  store.requirements.push(newReq)
  saveStore(store)
  return newReq
}

/**
 * 取得所有未滿足需求（按出現次數降序排列）
 */
export function getPendingRequirements(): UserRequirement[] {
  const { requirements } = loadStore()
  return requirements
    .filter((r) => r.status === 'pending')
    .sort((a, b) => b.count - a.count)
}

/**
 * 取得全部需求記錄（含已解決）
 */
export function getAllRequirements(): UserRequirement[] {
  return loadStore().requirements
}

/**
 * 將需求記錄匯出為 JSON 字串（可下載成 .json 檔案）
 */
export function exportRequirementsAsJSON(): string {
  const { requirements } = loadStore()
  const payload = {
    _description: 'EasyUse AR Editor — 用戶未滿足需求收集',
    _note: '此檔案可作為素材庫擴充的優先採購清單，count 越高代表需求越迫切。',
    version: 1,
    exportedAt: new Date().toISOString(),
    summary: {
      total: requirements.length,
      pending: requirements.filter((r) => r.status === 'pending').length,
      resolved: requirements.filter((r) => r.status === 'resolved').length,
    },
    requirements: requirements.sort((a, b) => b.count - a.count),
  }
  return JSON.stringify(payload, null, 2)
}

/**
 * 觸發瀏覽器下載需求 JSON 檔案
 */
export function downloadRequirementsJSON(): void {
  const json = exportRequirementsAsJSON()
  const blob = new Blob([json], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `user-requirements-${new Date().toISOString().slice(0, 10)}.json`
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}

/**
 * 將某個 keyword 的需求標記為已解決
 */
export function resolveRequirement(keyword: string): void {
  const store = loadStore()
  store.requirements
    .filter((r) => r.keyword.toLowerCase() === keyword.toLowerCase())
    .forEach((r) => { r.status = 'resolved' })
  saveStore(store)
}

/**
 * 清除所有需求記錄（開發用）
 */
export function clearAllRequirements(): void {
  saveStore({ version: 1, requirements: [] })
}
