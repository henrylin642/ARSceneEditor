/**
 * glbExporter.ts
 *
 * 使用 Three.js GLTFExporter 將場景物件匯出為 .glb 二進位檔案。
 *
 * 匯出範圍：
 *  - 只包含使用者新增的物件（透過 sceneRegistry 取得的 userObjectsGroup）
 *  - 自動略過粒子效果（userData.isParticle === true）
 *  - 保留所有 Mesh、材質與貼圖
 */
import * as THREE from 'three'
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js'
import { getRegistry } from '../utils/sceneRegistry'

/**
 * 在 source 樹中找到所有 name === '__anim_offset__' 的 group，
 * 先存儲原始 transform，重置為 identity，待 clone 完成後再还原。
 * 這樣可確保 clone 正確捕捉 identity 狀態，避免動畫播放中 scale=0 導致導出空白。
 */
function withAnimGroupsReset(
  root: THREE.Object3D,
  fn: () => void,
): void {
  type Snapshot = { obj: THREE.Object3D; p: THREE.Vector3; r: THREE.Euler; s: THREE.Vector3 }
  const snapshots: Snapshot[] = []

  root.traverse((node) => {
    if (node.name === '__anim_offset__') {
      snapshots.push({
        obj: node,
        p: node.position.clone(),
        r: node.rotation.clone(),
        s: node.scale.clone(),
      })
      node.position.set(0, 0, 0)
      node.rotation.set(0, 0, 0)
      node.scale.set(1, 1, 1)
    }
  })

  try {
    fn()
  } finally {
    for (const snap of snapshots) {
      snap.obj.position.copy(snap.p)
      snap.obj.rotation.copy(snap.r)
      snap.obj.scale.copy(snap.s)
    }
  }
}

/** 遞迴過濾 userObjectsGroup：複製並移除粒子相關節點 */
function buildExportGroup(source: THREE.Object3D): THREE.Group {
  const exportRoot = new THREE.Group()
  exportRoot.name = 'SceneRoot'

  source.children.forEach((child) => {
    // 跳過獨立粒子物件（userData.isParticle）
    if (child.userData?.isParticle) return

    // 深層複製（此時 __anim_offset__ 已被調用者重置為 identity）
    const clone = child.clone(true)

    // 收集需移除的粒子節點（Points）
    const toRemove: THREE.Object3D[] = []

    clone.traverse((node) => {
      // 粒子效果（Points）：標記待移除
      if (node instanceof THREE.Points) {
        toRemove.push(node)
        return
      }
      // 一般 Mesh：clone 材質並確保 shadow
      if (node instanceof THREE.Mesh) {
        if (Array.isArray(node.material)) {
          node.material = node.material.map((m: THREE.Material) => m.clone())
        } else if (node.material) {
          node.material = node.material.clone()
        }
        node.castShadow = true
        node.receiveShadow = true
      }
    })

    for (const node of toRemove) {
      node.parent?.remove(node)
    }

    exportRoot.add(clone)
  })

  return exportRoot
}

/**
 * 匯出場景為 .glb 並自動觸發下載。
 *
 * @param filename  不含副檔名的檔案名稱
 * @param onProgress 可選的進度回呼（0–1），若 GLTFExporter 有進度資訊時呼叫
 */
export function exportSceneAsGLB(
  filename: string,
  onProgress?: (progress: number) => void,
): Promise<void> {
  return new Promise((resolve, reject) => {
    const { userObjectsGroup } = getRegistry()

    if (!userObjectsGroup) {
      reject(new Error('場景尚未就緒，請確認已開啟 3D 檢視區。'))
      return
    }

    if (userObjectsGroup.children.length === 0) {
      reject(new Error('場景中沒有任何物件，請先新增物件再匯出。'))
      return
    }

    // 建立純粹的匯出場景（不含 Grid、Gizmo、TransformControls 等）
    // 在 withAnimGroupsReset 內執行，確保所有 __anim_offset__ group 先重置為
    // identity 再 clone，徹底避免動畫播放中 scale/position 影響匯出結果。
    let exportScene: THREE.Scene | null = null

    withAnimGroupsReset(userObjectsGroup, () => {
      exportScene = new THREE.Scene()

      const ambient = new THREE.AmbientLight(0xffffff, 1.0)
      ambient.name = 'AmbientLight'
      exportScene.add(ambient)

      const directional = new THREE.DirectionalLight(0xffffff, 1.5)
      directional.name = 'DirectionalLight'
      directional.position.set(5, 10, 5)
      exportScene.add(directional)

      exportScene.add(buildExportGroup(userObjectsGroup))
    })

    const exporter = new GLTFExporter()

    exporter.parse(
      exportScene!,
      (result) => {
        try {
          const buffer = result as ArrayBuffer
          const blob = new Blob([buffer], { type: 'model/gltf-binary' })
          const url = URL.createObjectURL(blob)
          const a = document.createElement('a')
          const safeName = filename.replace(/[^\w\u4e00-\u9fff\-_ ]/g, '_')
          a.href = url
          a.download = `${safeName}.glb`
          document.body.appendChild(a)
          a.click()
          document.body.removeChild(a)
          setTimeout(() => URL.revokeObjectURL(url), 5000)
          onProgress?.(1)
          resolve()
        } catch (err) {
          reject(err)
        }
      },
      (error) => {
        reject(error instanceof Error ? error : new Error(String(error)))
      },
      {
        binary: true,            // 輸出 .glb（二進位格式）
        embedImages: true,       // 將貼圖嵌入 GLB 檔
        onlyVisible: true,       // 只匯出 visible 的物件
        trs: false,              // 使用 matrix（而非 trs），相容性更廣
        truncateDrawRange: true, // 最佳化幾何 buffer 大小
      },
    )
  })
}
