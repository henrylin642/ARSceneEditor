import type { SceneObject, SceneLight } from '../types/scene'

export interface SerializedScene {
  objects: SceneObject[]
  light: SceneLight
}

export function serializeScene(
  objects: SceneObject[],
  light: SceneLight
): string {
  const scene: SerializedScene = { objects, light }
  return JSON.stringify(scene, null, 2)
}

export function deserializeScene(json: string): SerializedScene | null {
  try {
    return JSON.parse(json) as SerializedScene
  } catch {
    return null
  }
}

/** 將場景簡化為給 AI 閱讀的摘要（減少 token 用量） */
export function sceneToAISummary(
  objects: SceneObject[],
  light: SceneLight
): string {
  const summary = {
    objectCount: objects.length,
    objects: objects.map((o) => ({
      id: o.id,
      name: o.name,
      geometry: o.geometry,
      position: o.position,
      rotation: o.rotation,
      scale: o.scale,
      color: o.color,
      visible: o.visible,
    })),
    light,
  }
  return JSON.stringify(summary)
}
