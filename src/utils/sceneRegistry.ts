/**
 * sceneRegistry.ts
 *
 * 模組級 singleton，讓 R3F Canvas 外部（例如 DialogManager）
 * 能取得 Three.js scene、renderer 以及專屬的使用者物件 Group。
 */
import * as THREE from 'three'

interface SceneRegistry {
  scene: THREE.Scene | null
  gl: THREE.WebGLRenderer | null
  /** 只包含使用者新增物件的 Group（不含 Grid、Gizmo 等編輯器元素） */
  userObjectsGroup: THREE.Group | null
}

const registry: SceneRegistry = {
  scene: null,
  gl: null,
  userObjectsGroup: null,
}

export function registerScene(scene: THREE.Scene, gl: THREE.WebGLRenderer): void {
  registry.scene = scene
  registry.gl = gl
}

export function registerUserObjectsGroup(group: THREE.Group | null): void {
  registry.userObjectsGroup = group
}

export function getRegistry(): Readonly<SceneRegistry> {
  return registry
}
