import { create } from 'zustand'
import type { SceneObject, SceneLight } from '../types/scene'
import { nanoid } from '../utils/nanoid'

/** 延遲取得 editorStore，避免循環引用 */
const getEditorStore = () => import('./editorStore').then((m) => m.useEditorStore)
const markDirtyAsync = () => getEditorStore().then((store) => store.getState().markDirty())

export type TransformMode = 'translate' | 'rotate' | 'scale'
export type TransformSpace = 'world' | 'local'

interface HistoryState {
  objects: SceneObject[]
  selectedId: string | null
  light: SceneLight
}

const MAX_HISTORY = 50

interface SceneStore {
  objects: SceneObject[]
  selectedId: string | null
  /** AI 聊天的目標物件 ID —— 選取物件時更新，但點擊空白處 (selectObject(null)) 不會清除 */
  chatContextId: string | null
  light: SceneLight

  // 變換模式
  transformMode: TransformMode
  setTransformMode: (mode: TransformMode) => void

  // 變換空間（Global / Local）
  transformSpace: TransformSpace
  setTransformSpace: (space: TransformSpace) => void
  toggleTransformSpace: () => void

  // OrbitControls 互斥（拖曳 Gizmo 時停用）
  isTransforming: boolean
  setIsTransforming: (v: boolean) => void

  // Undo / Redo
  past: HistoryState[]
  future: HistoryState[]
  undo: () => void
  redo: () => void

  // 物件操作
  addObject: (partial: Partial<SceneObject> & { geometry?: SceneObject['geometry'] }) => string
  removeObject: (id: string) => void
  updateObject: (id: string, changes: Partial<SceneObject>, pushHistory?: boolean) => void
  selectObject: (id: string | null) => void
  /** 明確指定 AI 聊天的目標物件（通常不需手動呼叫，selectObject 會自動同步） */
  setChatContextId: (id: string | null) => void
  duplicateObject: (id: string) => string | null
  clearScene: () => void
  /** 直接還原完整物件陣列（用於載入 .eua 檔案，保留原始 ID） */
  setObjects: (objects: SceneObject[]) => void

  // 燈光操作
  setLight: (changes: Partial<SceneLight>) => void
}

const defaultLight: SceneLight = {
  ambientIntensity: 1.0,
  directionalIntensity: 1.5,
  directionalPosition: [5, 10, 5],
  backgroundColor: '#08070f',
}

export const useSceneStore = create<SceneStore>((set, get) => ({
  objects: [],
  selectedId: null,
  chatContextId: null,
  light: defaultLight,

  // \u8b8a\u63db\u6a21\u5f0f
  transformMode: 'translate',
  setTransformMode: (mode) => set({ transformMode: mode }),

  // \u8b8a\u63db\u7a7a\u9593
  transformSpace: 'world',
  setTransformSpace: (space) => set({ transformSpace: space }),
  toggleTransformSpace: () => set((s) => ({ transformSpace: s.transformSpace === 'world' ? 'local' : 'world' })),

  // OrbitControls \u4e92\u65a5
  isTransforming: false,
  setIsTransforming: (v) => set({ isTransforming: v }),

  // \u6b77\u53f2\u5806\u758a
  past: [],
  future: [],

  undo: () => {
    const { past, objects, selectedId, light, future } = get()
    if (past.length === 0) return
    const prev = past[past.length - 1]
    set({
      past: past.slice(0, -1),
      future: [{ objects, selectedId, light }, ...future].slice(0, MAX_HISTORY),
      objects: prev.objects,
      selectedId: prev.selectedId,
      light: prev.light,
    })
  },

  redo: () => {
    const { past, objects, selectedId, light, future } = get()
    if (future.length === 0) return
    const next = future[0]
    set({
      past: [...past, { objects, selectedId, light }].slice(-MAX_HISTORY),
      future: future.slice(1),
      objects: next.objects,
      selectedId: next.selectedId,
      light: next.light,
    })
  },

  addObject: (partial) => {
    const { objects, selectedId, light, past } = get()
    // 粒子物件上限 4 個
    if (partial.source === 'particle') {
      const particleCount = objects.filter((o) => o.source === 'particle').length
      if (particleCount >= 4) return ''
    }
    const id = nanoid()
    const isAsset    = partial.source === 'asset'
    const isParticle = partial.source === 'particle'
    const defaultName = isAsset
      ? (partial.assetId ?? 'asset')
      : isParticle
        ? (partial.particleTemplateId ?? 'particle')
        : `${partial.geometry ?? 'box'}_${id.slice(0, 4)}`
    const obj: SceneObject = {
      id,
      name: partial.name ?? defaultName,
      geometry: partial.geometry ?? 'box',
      position: partial.position ?? [0, 0.5, 0],
      rotation: partial.rotation ?? [0, 0, 0],
      scale: partial.scale ?? [1, 1, 1],
      color: partial.color ?? '#4a90d9',
      visible: partial.visible ?? true,
      source: partial.source ?? 'primitive',
      assetId: partial.assetId,
      particleTemplateId: partial.particleTemplateId,
    }
    set({
      past: [...past, { objects, selectedId, light }].slice(-MAX_HISTORY),
      future: [],
      objects: [...objects, obj],
      selectedId: id,  // 新增物件後自動選取
      chatContextId: id, // 同步更新 AI 聊天目標
    })
    markDirtyAsync()
    return id
  },

  removeObject: (id) => {
    const { objects, selectedId, chatContextId, light, past } = get()
    set({
      past: [...past, { objects, selectedId, light }].slice(-MAX_HISTORY),
      future: [],
      objects: objects.filter((o) => o.id !== id),
      selectedId: selectedId === id ? null : selectedId,
      chatContextId: chatContextId === id ? null : chatContextId, // 刪除時同步清除 AI 目標
    })
    markDirtyAsync()
  },

  // updateObject: pushHistory=false 用於即時同步（Gizmo 拖曳、屬性面板打字）
  // 重大操作（拖曳結束）傳 true 推歷史
  updateObject: (id, changes, pushHistory = false) => {
    set((state) => {
      const past = pushHistory
        ? [...state.past, { objects: state.objects, selectedId: state.selectedId, light: state.light }].slice(-MAX_HISTORY)
        : state.past
      const future = pushHistory ? [] : state.future
      // 過濾掉 undefined，防止意外覆蓋既有欄位
      const safeChanges = Object.fromEntries(
        Object.entries(changes).filter(([, v]) => v !== undefined)
      )
      return {
        past,
        future,
        objects: state.objects.map((o) => (o.id === id ? { ...o, ...safeChanges } : o)),
      }
    })
    markDirtyAsync()
  },

  selectObject: (id) => {
    // selectedId 始終跟著更新（含 null，讓 3D 視口可取消高亮）
    // chatContextId 只在選取「真實物件」時更新，點擊空白處 (id=null) 不清除
    // → AI 對話永遠記住最後一次選取的物件
    if (id !== null) {
      set({ selectedId: id, chatContextId: id })
    } else {
      set({ selectedId: null })
    }
  },

  setChatContextId: (id) => set({ chatContextId: id }),


  duplicateObject: (id) => {
    const { objects, selectedId, light, past } = get()
    const src = objects.find((o) => o.id === id)
    if (!src) return null
    // 粒子物件上限 4 個
    if (src.source === 'particle') {
      const particleCount = objects.filter((o) => o.source === 'particle').length
      if (particleCount >= 4) return null
    }
    const newId = nanoid()
    const copy: SceneObject = {
      ...src,
      id: newId,
      name: `${src.name} (copy)`,
      position: [src.position[0] + 0.5, src.position[1], src.position[2] + 0.5],
    }
    set({
      past: [...past, { objects, selectedId, light }].slice(-MAX_HISTORY),
      future: [],
      objects: [...objects, copy],
      selectedId: newId,
      chatContextId: newId, // 複製物件後同步更新 AI 目標
    })
    markDirtyAsync()
    return newId
  },

  clearScene: () => {
    const { objects, selectedId, light, past } = get()
    set({
      past: [...past, { objects, selectedId, light }].slice(-MAX_HISTORY),
      future: [],
      objects: [],
      selectedId: null,
      chatContextId: null, // 清空場景時一併清除 AI 目標
    })
    markDirtyAsync()
  },

  setObjects: (objects) => {
    set({ objects, selectedId: null, chatContextId: null, past: [], future: [] })
  },

  setLight: (changes) => {
    const { objects, selectedId, light, past } = get()
    // 過濾 undefined，防止意外蓋掉既有燈光值
    const safeChanges = Object.fromEntries(
      Object.entries(changes).filter(([, v]) => v !== undefined)
    ) as Partial<SceneLight>
    set({
      past: [...past, { objects, selectedId, light }].slice(-MAX_HISTORY),
      future: [],
      light: { ...light, ...safeChanges },
    })
    markDirtyAsync()
  },
}))
