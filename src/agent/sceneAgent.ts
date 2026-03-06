import type { SceneAction, AddObjectPayload, AddParticlePayload, LoadAssetPayload, ModifyObjectPayload, ModifyMaterialPayload, RemoveObjectPayload, SetLightPayload, RecordRequirementPayload } from '../types/agent'
import { useSceneStore } from '../store/sceneStore'
import { getAssetById } from '../services/assetCatalog'
import { recordRequirement } from '../services/userRequestService'

/**
 * 執行 Gemini 回傳的場景指令陣列
 */
export function executeActions(actions: SceneAction[]): void {
  const store = useSceneStore.getState()

  for (const action of actions) {
    switch (action.type) {
      case 'LOAD_ASSET': {
        const p = action.payload as LoadAssetPayload
        const asset = getAssetById(p.assetId)
        if (!asset) {
          console.warn(`[SceneAgent] LOAD_ASSET: 找不到素材 id="${p.assetId}"`)
          break
        }
        store.addObject({
          source: 'asset',
          assetId: asset.id,
          name: p.name ?? asset.name,
          position: p.position,
          rotation: p.rotation,
          scale: p.scale,
        })
        break
      }

      case 'ADD_OBJECT': {
        const p = action.payload as AddObjectPayload
        store.addObject({
          geometry: p.geometry,
          name: p.name,
          position: p.position,
          rotation: p.rotation,
          scale: p.scale,
          color: p.color,
        })
        break
      }

      case 'ADD_PARTICLE': {
        const p = action.payload as AddParticlePayload
        store.addObject({
          source: 'particle',
          particleTemplateId: p.particleTemplateId,
          name: p.name ?? p.particleTemplateId,
          position: p.position,
          rotation: p.rotation,
          scale: p.scale,
          particleParams: p.particleParams,
        })
        break
      }

      case 'MODIFY_OBJECT': {
        const p = action.payload as ModifyObjectPayload
        // 只取 AI 有明確提供的欄位，避免 undefined 覆蓋原有值
        const changes: Record<string, unknown> = {}
        if (p.name     !== undefined) changes.name     = p.name
        if (p.position !== undefined) changes.position = p.position
        if (p.rotation !== undefined) changes.rotation = p.rotation
        if (p.scale    !== undefined) changes.scale    = p.scale
        if (p.color    !== undefined) changes.color    = p.color
        if (p.visible  !== undefined) changes.visible  = p.visible
        if (p.particleTemplateId !== undefined) changes.particleTemplateId = p.particleTemplateId
        if (p.animation !== undefined) {
          // 深層合併 animation，保留未提及的子欄位
          const obj = store.objects.find((o) => o.id === p.id)
          const existingAnim = obj?.animation ?? { objectAnimation: null, particleEffect: null }
          changes.animation = { ...existingAnim, ...p.animation }
        }
        store.updateObject(p.id, changes)
        break
      }

      case 'MODIFY_MATERIAL': {
        const p = action.payload as ModifyMaterialPayload
        // 深層合併 materialOverrides，避免覆蓋其他材質的設定
        const obj = store.objects.find((o) => o.id === p.id)
        if (!obj) {
          console.warn(`[SceneAgent] MODIFY_MATERIAL: 找不到物件 id="${p.id}"`)
          break
        }
        const currentOverrides = obj.materialOverrides ?? {}
        const updatedOverrides = {
          ...currentOverrides,
          [p.materialName]: {
            ...(currentOverrides[p.materialName] ?? {}),
            ...p.properties,
          },
        }
        store.updateObject(p.id, { materialOverrides: updatedOverrides }, true)
        break
      }

      case 'REMOVE_OBJECT': {
        const p = action.payload as RemoveObjectPayload
        store.removeObject(p.id)
        break
      }

      case 'SELECT_OBJECT': {
        const p = action.payload as { id: string }
        store.selectObject(p.id)
        break
      }

      case 'CLEAR_SCENE': {
        store.clearScene()
        break
      }

      case 'SET_LIGHT': {
        const p = action.payload as SetLightPayload
        // 只取 AI 有明確提供的欄位，避免 undefined 蓋掉既有燈光值
        const lightChanges: Partial<SetLightPayload> = {}
        if (p.ambientIntensity    !== undefined) lightChanges.ambientIntensity    = p.ambientIntensity
        if (p.directionalIntensity !== undefined) lightChanges.directionalIntensity = p.directionalIntensity
        if (p.directionalPosition  !== undefined) lightChanges.directionalPosition  = p.directionalPosition
        store.setLight(lightChanges)
        break
      }

      case 'RECORD_REQUIREMENT': {
        // 記錄用戶請求但素材庫目前尚未提供的物件需求
        const p = action.payload as RecordRequirementPayload
        const req = recordRequirement(
          p.keyword,
          /* originalMessage 由 Agent 層傳入，這裡以 keyword 代替 */
          p.keyword,
          p.inferredCategory ?? '未分類'
        )
        console.info(
          `[SceneAgent] RECORD_REQUIREMENT: 已記錄需求「${req.keyword}」(id: ${req.id}, count: ${req.count})`
        )
        break
      }

      default:
        console.warn('[SceneAgent] 未知指令:', action.type)
    }
  }
}
