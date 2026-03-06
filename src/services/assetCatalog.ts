import type { Asset } from '../types/scene'
import { loadAllAssetsFromIndex } from './assetIndexLoader'

/**
 * Asset 素材庫
 *
 * 如何新增素材（不需改程式碼）：
 *  1. 將 .glb 模型放入 public/assets/models/<category>/<sub>/
 *  2. 將縮圖（.jpg）放入 public/thumbnail/models/<category>/<sub>/
 *  3. 更新對應層級的 index.json（sub/index.json、category/index.json）
 *
 * 執行階段：
 *  - app 啟動時 main.tsx 會呼叫 initAssetCatalog()，
 *    從 index.json 動態載入所有素材並取代靜態預設值。
 *  - 靜態 STATIC_ASSETS 作為載入前的編譯期 fallback。
 */

// ─── 中文關鍵詞同義詞對照表 ──────────────────────────────────────────────────
// 用於將用戶輸入的模糊關鍵詞映射到可搜尋的 tags
// key = 用戶可能說的詞；value = 對應的搜尋 tags
const KEYWORD_SYNONYMS: Record<string, string[]> = {
  // 椅子類
  椅子: ['椅子', '座椅'],
  椅: ['椅子', '座椅'],
  座椅: ['椅子', '座椅'],
  凳子: ['椅子', '座椅'],
  凳: ['椅子', '座椅'],
  // 沙發類
  沙發: ['沙發', '座椅', '家具', '室內'],
  沙發椅: ['沙發', '座椅', '家具', '室內'],
  多人沙發: ['沙發', '多人', '座椅', '家具', '室內'],
  // 桌子類
  桌子: ['桌子', '桌', '家具'],
  桌: ['桌子', '桌', '家具'],
  餐桌: ['桌子', '餐桌', '家具'],
  咖啡桌: ['桌子', '咖啡桌', '家具'],
  // 燈具類
  燈: ['燈', '燈具', '室內'],
  檯燈: ['燈', '檯燈', '燈具'],
  落地燈: ['燈', '落地燈', '燈具'],
  // 電器類
  電視: ['電視', '電器', '室內'],
  電視機: ['電視', '電器', '室內'],
  冰箱: ['冰箱', '電器', '廚房'],
  // 收納類
  櫃子: ['櫃子', '收納', '家具'],
  書櫃: ['書櫃', '收納', '家具'],
  衣櫃: ['衣櫃', '收納', '家具'],
  // 其他
  植物: ['植物', '裝飾', '室內'],
  地毯: ['地毯', '裝飾', '室內'],
  窗簾: ['窗簾', '裝飾', '室內'],
}

// ─── 靜態預設（編譯期 fallback）────────────────────────────────────────────
const STATIC_ASSETS: Asset[] = [
  {
    id: 'chair_modern_8a84c75258',
    name: '現代椅子 A',
    category: '家具',
    filePath: '/assets/models/interior/chair/chair_modern_8a84c75258.glb',
    thumbnail: '/thumbnail/models/interior/chair/chair_modern_8a84c75258.jpg',
    tags: ['椅子', '家具', '室內', '座椅', '現代'],
  },
  {
    id: 'chair_modern_8a84c75277',
    name: '現代椅子 B',
    category: '家具',
    filePath: '/assets/models/interior/chair/chair_modern_8a84c75277.glb',
    thumbnail: '/thumbnail/models/interior/chair/chair_modern_8a84c75277.jpg',
    tags: ['椅子', '家具', '室內', '座椅', '現代'],
  },
  {
    id: 'sofa_4672348765',
    name: '沙發 A',
    category: '家具',
    filePath: '/assets/models/interior/sofa/sofa_4672348765.glb',
    thumbnail: '/thumbnail/models/interior/sofa/sofa_4672348765.jpg',
    tags: ['沙發', '家具', '室內', '座椅'],
  },
  {
    id: 'Sofa_574938y567',
    name: '沙發 B',
    category: '家具',
    filePath: '/assets/models/interior/sofa/Sofa_574938y567.glb',
    thumbnail: '/thumbnail/models/interior/sofa/Sofa_574938y567.jpg',
    tags: ['沙發', '家具', '室內', '座椅'],
  },
  {
    id: 'sofa_multiple_t647i87640',
    name: '多人沙發',
    category: '家具',
    filePath: '/assets/models/interior/sofa/sofa_multiple_t647i87640.glb',
    thumbnail: '/thumbnail/models/interior/sofa/sofa_multiple_t647i87640.jpg',
    tags: ['沙發', '家具', '室內', '座椅', '多人'],
  },
]

// ─── 執行期快取（由 initAssetCatalog 更新）──────────────────────────────────
let _catalog: Asset[] = STATIC_ASSETS

/**
 * 從 index.json 動態載入所有素材以更新執行期快取。
 * 應在 app 啟動時（main.tsx）呼叫一次。
 * 若載入失敗，_catalog 維持靜態 fallback 不受影響。
 */
export async function initAssetCatalog(): Promise<void> {
  try {
    const loaded = await loadAllAssetsFromIndex()
    if (loaded.length > 0) {
      _catalog = loaded
      console.info(`[AssetCatalog] 已從索引載入 ${loaded.length} 個素材`)
    } else {
      console.warn('[AssetCatalog] 索引載入結果為空，維持靜態 fallback')
    }
  } catch (e) {
    console.warn('[AssetCatalog] 動態載入失敗，維持靜態 fallback:', e)
  }
}

/** 取得全部素材 */
export function getAllAssets(): Asset[] {
  return _catalog
}

/** 以 ID 取得單一素材（找不到回傳 undefined） */
export function getAssetById(id: string): Asset | undefined {
  return _catalog.find((a) => a.id === id)
}

/**
 * 以 tags 語意搜尋素材（用於 AI 比對）
 * 回傳 tags 有交集的素材，按相符數量排序
 */
export function findAssetsByTags(tags: string[]): Asset[] {
  const lower = tags.map((t) => t.toLowerCase())
  return _catalog.map((a) => {
    const matches = a.tags.filter((t) => lower.includes(t.toLowerCase())).length
    return { asset: a, matches }
  })
    .filter(({ matches }) => matches > 0)
    .sort((a, b) => b.matches - a.matches)
    .map(({ asset }) => asset)
}

/**
 * 將素材清單序列化為給 AI 閱讀的簡潔格式
 * 每行格式：id: name（category）— tags: tag1, tag2, ...
 */
export function serializeAssetsForPrompt(assets: Asset[]): string {
  if (assets.length === 0) return '（目前素材庫為空）'
  return assets
    .map((a) => `  - id: "${a.id}" | 名稱: ${a.name} | 分類: ${a.category} | tags: [${a.tags.join(', ')}]`)
    .join('\n')
}

// ─── 關鍵詞推薦 ───────────────────────────────────────────────────────────────

/**
 * 將用戶輸入的關鍵詞展開為搜尋 tags（使用同義詞對照表）
 * 例如輸入「沙發」→ ['沙發', '家具', '室內']
 */
function expandKeywordToTags(keyword: string): string[] {
  const normalized = keyword.trim().toLowerCase()
  // 先完整匹配
  for (const [k, tags] of Object.entries(KEYWORD_SYNONYMS)) {
    if (k.toLowerCase() === normalized) return tags
  }
  // 再做部分包含匹配
  const partialMatches: string[] = []
  for (const [k, tags] of Object.entries(KEYWORD_SYNONYMS)) {
    if (normalized.includes(k.toLowerCase()) || k.toLowerCase().includes(normalized)) {
      partialMatches.push(...tags)
    }
  }
  if (partialMatches.length > 0) return [...new Set(partialMatches)]
  // 找不到映射 → 直接以原詞搜尋
  return [keyword.trim()]
}

/**
 * 以自然語言關鍵詞（中文）搜尋最相關的素材
 * 內部會先透過同義詞對照表展開關鍵詞，再比對 tags
 *
 * @returns 匹配的素材陣列（按相符分數降序排列）
 */
export function findAssetsByKeyword(keyword: string): Asset[] {
  const expandedTags = expandKeywordToTags(keyword)
  return findAssetsByTags(expandedTags)
}

/**
 * 檢查某個關鍵詞是否在素材庫中有任何對應物件
 */
export function hasMatchingAssets(keyword: string): boolean {
  return findAssetsByKeyword(keyword).length > 0
}

/**
 * 為「找不到對應素材」的查詢，取得最合適的替代品建議
 * 策略：先搜尋關鍵詞，如果完全沒有，則回傳同分類的所有素材作為參考
 *
 * @param keyword   用戶請求的物件名稱
 * @param maxCount  最多建議幾個（預設 3）
 */
export function getSuggestedAlternatives(keyword: string, maxCount = 3): Asset[] {
  // 先嘗試近似關鍵詞搜尋
  const direct = findAssetsByKeyword(keyword)
  if (direct.length > 0) return direct.slice(0, maxCount)

  // 再嘗試以分類回退（例如「沙發」找不到 → 推薦所有「家具」類）
  const categoryFallbackTags = expandKeywordToTags(keyword)
  // 找跟該分類相關的 tags 有交集的素材
  const fallback = _catalog.filter((a) =>
    a.tags.some((t) =>
      categoryFallbackTags.some((ft) => t.includes(ft) || ft.includes(t))
    )
  )
  if (fallback.length > 0) return fallback.slice(0, maxCount)

  // 最後 fallback → 全部素材（最多 maxCount 個）
  return _catalog.slice(0, maxCount)
}
