/**
 * assetIndexLoader.ts
 *
 * 資產索引載入服務
 *
 * 負責從 public/assets/models/ 各層的 index.json 動態載入素材清單，
 * 提供比靜態 assetCatalog.ts 更靈活的素材發現機制。
 * 可作為未來支援「動態新增素材不需改程式碼」的基礎建設。
 *
 * 索引層級：
 *  /assets/models/index.json                       ← 所有大分類
 *  /assets/models/<category>/index.json            ← 某分類的子類別
 *  /assets/models/<category>/<sub>/index.json      ← 某子類別的所有素材
 */

import type { Asset } from '../types/scene'

// ─── 型別定義（對應 index.json 結構）─────────────────────────────────────────

export interface ModelsRootIndex {
  version: number
  description: string
  updatedAt: string
  categories: CategoryEntry[]
}

export interface CategoryEntry {
  name: string
  label: string
  description: string
  path: string
  indexPath: string
}

export interface CategoryIndex {
  version: number
  category: string
  label: string
  updatedAt: string
  subCategories: SubCategoryEntry[]
}

export interface SubCategoryEntry {
  name: string
  label: string
  description: string
  tags: string[]
  path: string
  indexPath: string
  assetCount: number
}

export interface SubCategoryIndex {
  version: number
  category: string
  subCategory: string
  label: string
  updatedAt: string
  assets: AssetIndexEntry[]
}

export interface AssetIndexEntry {
  id: string
  name: string
  file: string
  path: string
  thumbnail: string
  tags: string[]
}

// ─── 快取 ─────────────────────────────────────────────────────────────────────

const _cache = new Map<string, unknown>()

async function fetchJSON<T>(url: string): Promise<T> {
  if (_cache.has(url)) return _cache.get(url) as T
  const res = await fetch(url)
  if (!res.ok) throw new Error(`[AssetIndexLoader] 無法載入 ${url}，狀態碼 ${res.status}`)
  const data = await res.json() as T
  _cache.set(url, data)
  return data
}

// ─── 公開 API ─────────────────────────────────────────────────────────────────

/**
 * 載入根層索引（所有大分類）
 */
export async function loadRootIndex(): Promise<ModelsRootIndex> {
  return fetchJSON<ModelsRootIndex>('/assets/models/index.json')
}

/**
 * 載入指定大分類的索引（子類別列表）
 * @param categoryName 分類名稱，如 'interior'
 */
export async function loadCategoryIndex(categoryName: string): Promise<CategoryIndex> {
  return fetchJSON<CategoryIndex>(`/assets/models/${categoryName}/index.json`)
}

/**
 * 載入指定子類別的索引（素材列表）
 * @param categoryName    大分類名稱，如 'interior'
 * @param subCategoryName 子類別名稱，如 'chair'
 */
export async function loadSubCategoryIndex(
  categoryName: string,
  subCategoryName: string
): Promise<SubCategoryIndex> {
  return fetchJSON<SubCategoryIndex>(
    `/assets/models/${categoryName}/${subCategoryName}/index.json`
  )
}

/**
 * 遞歸載入所有素材，合併成完整的 Asset 陣列
 * 適合用於「完整目錄」或搜尋場景
 */
export async function loadAllAssetsFromIndex(): Promise<Asset[]> {
  const result: Asset[] = []
  try {
    const root = await loadRootIndex()
    for (const cat of root.categories) {
      try {
        const catIndex = await loadCategoryIndex(cat.name)
        for (const sub of catIndex.subCategories) {
          try {
            const subIndex = await loadSubCategoryIndex(cat.name, sub.name)
            for (const entry of subIndex.assets) {
              result.push({
                id: entry.id,
                name: entry.name,
                category: sub.label,
                filePath: entry.path,
                thumbnail: entry.thumbnail,
                tags: entry.tags,
              })
            }
          } catch (e) {
            console.warn(`[AssetIndexLoader] 跳過子類別 ${cat.name}/${sub.name}:`, e)
          }
        }
      } catch (e) {
        console.warn(`[AssetIndexLoader] 跳過分類 ${cat.name}:`, e)
      }
    }
  } catch (e) {
    console.warn('[AssetIndexLoader] 根索引載入失敗，回退至靜態目錄:', e)
  }
  return result
}

/**
 * 取得所有子類別的 tags 摘要（用於 AI 推薦比對）
 * 回傳格式：{ '椅子': ['椅子', '座椅', '家具', '室內'], ... }
 */
export async function getSubCategoryTagsMap(): Promise<Record<string, string[]>> {
  const map: Record<string, string[]> = {}
  try {
    const root = await loadRootIndex()
    for (const cat of root.categories) {
      const catIndex = await loadCategoryIndex(cat.name)
      for (const sub of catIndex.subCategories) {
        map[sub.label] = sub.tags
      }
    }
  } catch (e) {
    console.warn('[AssetIndexLoader] getSubCategoryTagsMap 失敗:', e)
  }
  return map
}
