import { create } from 'zustand'
import { RECENT_FILES_KEY, MAX_RECENT_FILES } from '../types/eua'
import type { RecentFile } from '../types/eua'

// ─── Dialog 狀態型別 ──────────────────────────────────────────────────────────

export type DialogType =
  | 'none'
  | 'new-scene'
  | 'save-scene'
  | 'save-as'
  | 'export'
  | 'unsaved-changes'
  | 'clear-scene'
  | 'about'
  | 'crash-recovery'

export interface DialogState {
  type: DialogType
  /** 當 unsaved-changes 確認儲存後，要執行的後續動作 */
  pendingAction?: () => void
}

// ─── Editor Store 介面 ────────────────────────────────────────────────────────

interface EditorStore {
  // 場景元資料
  sceneName: string
  isDirty: boolean
  /** 目前開啟的 FileSystemFileHandle（File System Access API） */
  fileHandle: FileSystemFileHandle | null

  // 面板顯示狀態
  showHierarchy: boolean
  showProperties: boolean
  showChat: boolean

  // Dialog 狀態
  dialog: DialogState

  // 自動儲存狀態
  autoSaveStatus: 'idle' | 'saving' | 'saved' | 'error'
  autoSaveTime: string | null  // 最後成功自動儲存的時間，ISO 8601

  // 最近開啟的檔案（從 localStorage 讀取）
  recentFiles: RecentFile[]

  // Actions
  setSceneName: (name: string) => void
  markDirty: () => void
  markSaved: (handle?: FileSystemFileHandle | null) => void

  toggleHierarchy: () => void
  toggleProperties: () => void
  toggleChat: () => void
  setShowChat: (show: boolean) => void

  openDialog: (type: DialogType, pendingAction?: () => void) => void
  closeDialog: () => void

  setAutoSaveStatus: (status: EditorStore['autoSaveStatus'], time?: string) => void

  loadRecentFiles: () => void
  addRecentFile: (entry: RecentFile) => void
  clearRecentFiles: () => void
}

// ─── Store 實作 ───────────────────────────────────────────────────────────────

export const useEditorStore = create<EditorStore>((set, get) => ({
  sceneName: '',
  isDirty: false,
  fileHandle: null,

  showHierarchy: true,
  showProperties: true,
  showChat: true,

  dialog: { type: 'none' },

  autoSaveStatus: 'idle',
  autoSaveTime: null,

  recentFiles: [],

  setSceneName: (name) => set({ sceneName: name }),

  // guard：isDirty 已為 true 時不再呼叫 set，避免拖曳 Gizmo 時
  // 每幀 markDirtyAsync 觸發 set → 訂閱者通知 → 超過更新深度上限
  markDirty: () => { if (!get().isDirty) set({ isDirty: true }) },

  markSaved: (handle = undefined) => {
    const update: Partial<EditorStore> = { isDirty: false }
    if (handle !== undefined) update.fileHandle = handle
    set(update)
  },

  toggleHierarchy: () => set((s) => ({ showHierarchy: !s.showHierarchy })),
  toggleProperties: () => set((s) => ({ showProperties: !s.showProperties })),
  toggleChat: () => set((s) => ({ showChat: !s.showChat })),
  setShowChat: (show) => set({ showChat: show }),

  openDialog: (type, pendingAction) => set({ dialog: { type, pendingAction } }),
  closeDialog: () => set({ dialog: { type: 'none' } }),

  setAutoSaveStatus: (status, time) =>
    set({ autoSaveStatus: status, autoSaveTime: time ?? get().autoSaveTime }),

  loadRecentFiles: () => {
    try {
      const raw = localStorage.getItem(RECENT_FILES_KEY)
      if (!raw) return
      // FileSystemFileHandle 無法直接序列化，僅保留 metadata（name, savedAt）
      const parsed = JSON.parse(raw) as Array<{ name: string; savedAt: string }>
      // handle 無法從 JSON 還原，所以只保存 name/savedAt
      set({ recentFiles: parsed.map((r) => ({ name: r.name, savedAt: r.savedAt, handle: null as unknown as FileSystemFileHandle })) })
    } catch {
      // 略過損壞的 localStorage 資料
    }
  },

  addRecentFile: (entry) => {
    const current = get().recentFiles
    // 去重（同名）並插入到最前
    const filtered = current.filter((r) => r.name !== entry.name)
    const next = [entry, ...filtered].slice(0, MAX_RECENT_FILES)
    set({ recentFiles: next })
    try {
      // 只儲存 name 和 savedAt（handle 無法序列化）
      localStorage.setItem(
        RECENT_FILES_KEY,
        JSON.stringify(next.map((r) => ({ name: r.name, savedAt: r.savedAt })))
      )
    } catch {
      // 略過 localStorage 額度不足
    }
  },

  clearRecentFiles: () => {
    set({ recentFiles: [] })
    localStorage.removeItem(RECENT_FILES_KEY)
  },
}))
