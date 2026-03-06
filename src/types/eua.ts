import type { SceneObject, SceneLight } from './scene'

// ─── EUA 檔案格式型別定義 ────────────────────────────────────────────────────

export interface EUAFile {
  meta: EUAMeta
  scene: EUAScene
  assets: EUAAsset[]
  conversation: EUAMessage[]
}

export interface EUAMeta {
  version: string            // e.g. "1.0.0" Semantic Versioning
  appName: 'EasyUse AR Editor'
  createdAt: string          // ISO 8601
  updatedAt: string          // ISO 8601
  sceneName: string          // 用戶輸入的場景名稱
}

export interface EUAScene {
  objects: SceneObject[]     // 對應 src/types/scene.ts
  light: SceneLight          // 對應 src/types/scene.ts
}

export interface EUAAsset {
  assetId: string
  name: string
  category: string
  tags: string[]
  mimeType: 'model/gltf-binary'
  data: string               // GLB Base64 編碼
  thumbnail?: string         // JPG/PNG Base64 編碼
  originalSize: number       // 原始 GLB 檔案大小（bytes）
}

export interface EUAMessage {
  role: 'user' | 'model'
  content: string
  timestamp: string          // ISO 8601
}

// ─── 大小限制 ────────────────────────────────────────────────────────────────

export const EUA_LIMITS = {
  MAX_OBJECTS: 100,
  MAX_TOTAL_ASSET_SIZE: 500 * 1024 * 1024, // 500 MB
} as const

// ─── 目前 APP 版本 ───────────────────────────────────────────────────────────

export const APP_VERSION = '1.0.0'

// ─── 最近開啟記錄（localStorage 中的格式）───────────────────────────────────

export interface RecentFile {
  name: string
  handle: FileSystemFileHandle
  savedAt: string            // ISO 8601
}

export const RECENT_FILES_KEY = 'eua_recent_files'
export const MAX_RECENT_FILES = 10
export const AUTOSAVE_KEY_PREFIX = 'eua_autosave_'
