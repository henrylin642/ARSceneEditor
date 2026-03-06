/**
 * materialStore.ts
 * 儲存從 GLB 場景即時萃取的材質資訊（非序列化資料，為執行期狀態）。
 * PropertiesPanel 利用這些資訊顯示目前材質值，並讓使用者做覆蓋編輯。
 */
import { create } from 'zustand'

/** 從 GLB Mesh 萃取的材質原始屬性 */
export interface ExtractedMaterial {
  /** THREE.Material.name，若為空則退回 meshName */
  materialName: string
  /** 所屬 Mesh 節點名稱 */
  meshName: string
  color: string
  roughness: number
  metalness: number
  emissive: string
  emissiveIntensity: number
  opacity: number
  transparent: boolean
  wireframe: boolean
  side: 0 | 1 | 2
  normalScaleX: number
  normalScaleY: number
  aoMapIntensity: number
  displacementScale: number
  displacementBias: number
  /** 原始 GLB 中已有的貼圖種類 */
  existingMaps: {
    map: boolean
    normalMap: boolean
    roughnessMap: boolean
    metalnessMap: boolean
    aoMap: boolean
    emissiveMap: boolean
    displacementMap: boolean
    alphaMap: boolean
  }
}

interface MaterialStore {
  /** key = SceneObject.id */
  extractedMaterials: Record<string, ExtractedMaterial[]>
  setExtractedMaterials: (objectId: string, materials: ExtractedMaterial[]) => void
  clearExtractedMaterials: (objectId: string) => void
}

export const useMaterialStore = create<MaterialStore>((set) => ({
  extractedMaterials: {},

  setExtractedMaterials: (objectId, materials) =>
    set((s) => ({
      extractedMaterials: { ...s.extractedMaterials, [objectId]: materials },
    })),

  clearExtractedMaterials: (objectId) =>
    set((s) => {
      const next = { ...s.extractedMaterials }
      delete next[objectId]
      return { extractedMaterials: next }
    }),
}))
