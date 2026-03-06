/** 動畫模板類型 */
export type AnimationType = 'object_animation' | 'particle_effect'

/** 動畫索引中的模板條目 */
export interface AnimationTemplate {
  id: string
  type: AnimationType
  category: string
  name: string
  file: string
  thumbnail?: string
  /** 顯示用 Emoji 圖示 */
  icon: string
}

export interface AnimationCategory {
  id: string
  label: string
}

export interface AnimationIndex {
  version: string
  lastUpdated: string
  categories: {
    object_animation: AnimationCategory[]
    particle_effect: AnimationCategory[]
  }
  animations: AnimationTemplate[]
}

let cache: AnimationIndex | null = null

/** 讀取動畫模板索引（有快取，只需載入一次） */
export async function loadAnimationIndex(): Promise<AnimationIndex> {
  if (cache) return cache
  const res = await fetch('/assets/animation/index.json')
  if (!res.ok) throw new Error(`無法載入動畫索引：${res.status}`)
  cache = (await res.json()) as AnimationIndex
  return cache
}

/** 依類型篩選模板 */
export function filterByType(
  templates: AnimationTemplate[],
  type: AnimationType,
): AnimationTemplate[] {
  return templates.filter((t) => t.type === type)
}

/** 讀取單一動畫模板詳細資料 */
export async function loadAnimationTemplate(file: string): Promise<unknown> {
  const res = await fetch(file)
  if (!res.ok) throw new Error(`無法載入動畫模板：${file}`)
  return res.json()
}
