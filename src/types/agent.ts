import type { GeometryType, MaterialProperties } from './scene'

export type ActionType =
  | 'ADD_OBJECT'
  | 'ADD_PARTICLE'
  | 'LOAD_ASSET'
  | 'REMOVE_OBJECT'
  | 'MODIFY_OBJECT'
  | 'MODIFY_MATERIAL'
  | 'SELECT_OBJECT'
  | 'CLEAR_SCENE'
  | 'SET_LIGHT'
  | 'RECORD_REQUIREMENT'

export interface AddParticlePayload {
  /** 粒子模板 ID，例如 "confetti"、"fire"、"snow" 等 */
  particleTemplateId: string
  name?: string
  position?: [number, number, number]
  rotation?: [number, number, number]
  scale?: [number, number, number]
  /** 粒子參數覆蓋 */
  particleParams?: import('./scene').ParticleParams
}

export interface AddObjectPayload {
  geometry: GeometryType
  position?: [number, number, number]
  rotation?: [number, number, number]
  scale?: [number, number, number]
  color?: string
  name?: string
}

export interface LoadAssetPayload {
  assetId: string               // 素材 ID，AI 從 Asset 清單中選
  name?: string
  position?: [number, number, number]
  rotation?: [number, number, number]
  scale?: [number, number, number]
}

export interface ModifyObjectPayload {
  id: string
  name?: string
  position?: [number, number, number]
  rotation?: [number, number, number]
  scale?: [number, number, number]
  color?: string
  visible?: boolean
  /** 設定物件動畫/粒子效果（適用於 primitive / asset） */
  animation?: import('./scene').AnimationState
  /** 設定獨立粒子物件的模板 ID（適用於 source === 'particle'） */
  particleTemplateId?: string
}

/**
 * 修改 GLB 物件的特定材質屬性（透過 materialOverrides）
 * materialName 可為具體材質名稱，或 '__all__' 表示套用到所有材質
 */
export interface ModifyMaterialPayload {
  id: string                        // SceneObject.id
  materialName: string              // materialName 或 '__all__'
  properties: MaterialProperties    // 要覆蓋的屬性（color、roughness 等）
}

export interface RemoveObjectPayload {
  id: string
}

export interface SelectObjectPayload {
  id: string
}

export interface SetLightPayload {
  ambientIntensity?: number
  directionalIntensity?: number
  directionalPosition?: [number, number, number]
}

/**
 * 記錄用戶提出但素材庫目前尚未有的需求
 */
export interface RecordRequirementPayload {
  /** 用戶請求的物件關鍵詞，如「沙發」、「電視機」 */
  keyword: string
  /** 推測分類，如「家具」、「電器」 */
  inferredCategory?: string
}

export type ActionPayload =
  | AddObjectPayload
  | AddParticlePayload
  | LoadAssetPayload
  | ModifyObjectPayload
  | ModifyMaterialPayload
  | RemoveObjectPayload
  | SelectObjectPayload
  | SetLightPayload
  | RecordRequirementPayload

export interface SceneAction {
  type: ActionType
  payload?: ActionPayload
}

/** 單一燈光建議方案（由 AI 回傳，使用者點選後直接執行） */
export interface LightSuggestion {
  /** 顯示在按鈕上的短名稱，例如「柔和日光」 */
  label: string
  /** 描述文字，例如「自然舒適的室內光線」 */
  description?: string
  /** 點選後直接執行的場景指令 */
  actions: SceneAction[]
  /** 點選後顯示的確認訊息 */
  message: string
}

/**
 * 材質選項（由 AI 回傳）
 * 當使用者要變更 GLB 物件顏色時，AI 列出所有可用材質讓使用者選擇
 */
export interface MaterialSuggestion {
  /** 顯示名稱，例如材質名稱或「全部材質」 */
  label: string
  /** 描述文字 */
  description?: string
  /** 點選後直接執行的 MODIFY_MATERIAL 指令 */
  actions: SceneAction[]
  /** 點選後顯示的確認訊息 */
  message: string
}

/**
 * 素材縮圖選項（由 AI 回傳）
 * 當素材庫有多個符合條件的素材時，顯示縮圖讓使用者選擇
 */
export interface AssetSuggestion {
  /** 素材 ID（對應 assetCatalog 中的 id） */
  assetId: string
  /** 顯示名稱 */
  label: string
  /** 縮圖路徑 */
  thumbnail: string
  /** 點選後直接執行的 LOAD_ASSET 指令 */
  actions: SceneAction[]
  /** 點選後顯示的確認訊息 */
  message: string
}

export interface AgentResponse {
  actions: SceneAction[]
  message: string
  /** 燈光建議選項（當使用者要求建立或調整燈光時提供） */
  suggestions?: LightSuggestion[]
  /** 材質選項（當使用者要變更 GLB 物件材質時提供） */
  materialSuggestions?: MaterialSuggestion[]
  /** 素材縮圖選項（當有多個符合條件的素材時讓使用者選擇） */
  assetSuggestions?: AssetSuggestion[]
}

export interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  timestamp: Date
  isStreaming?: boolean
  /** 燈光建議選項（點選後直接套用） */
  suggestions?: LightSuggestion[]
  /** 材質選項（點選後直接套用） */
  materialSuggestions?: MaterialSuggestion[]
  /** 素材縮圖選項（點選後直接載入素材） */
  assetSuggestions?: AssetSuggestion[]
}
