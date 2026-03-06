import { useRef, useCallback, useEffect, useMemo, useState, Suspense, type MutableRefObject } from 'react'
import { ThreeEvent, useThree, useFrame } from '@react-three/fiber'
import { TransformControls, useGLTF } from '@react-three/drei'
import { evaluateKeyframes } from '../../utils/animationEngine'
import type { AnimationTemplateData } from '../../utils/animationEngine'
import { loadAnimationIndex } from '../../services/animationCatalog'
import ParticleEffect from './ParticleEffect'
import * as THREE from 'three'

import type { Mesh, Group } from 'three'
import { useSceneStore } from '../../store/sceneStore'
import { useMaterialStore, type ExtractedMaterial } from '../../store/materialStore'
import type { SceneObject, MaterialProperties } from '../../types/scene'
import { getAssetById } from '../../services/assetCatalog'
import { registerUserObjectsGroup } from '../../utils/sceneRegistry'

// ─── Texture Cache（避免重複 load 同一 URL）────────────────────────────────
const textureCache = new Map<string, THREE.Texture>()
const textureLoader = new THREE.TextureLoader()

/**
 * 深層複製 GLB scene，並獨立複製每個 Mesh 的材質。
 * 使用 scene.clone(true) + 逐一 material.clone()，避免多個實例共享同一份
 * MeshStandardMaterial reference，防止 applyMaterialProps 互相污染觸發無限 render loop。
 */
function cloneWithMaterials(source: THREE.Group): THREE.Group {
  const clone = source.clone(true)
  clone.traverse((node) => {
    if (!(node instanceof THREE.Mesh)) return
    if (Array.isArray(node.material)) {
      node.material = node.material.map((m: THREE.Material) => m.clone())
    } else if (node.material) {
      node.material = node.material.clone()
    }
  })
  return clone
}

function loadTexture(url: string): THREE.Texture {
  if (textureCache.has(url)) return textureCache.get(url)!
  const tex = textureLoader.load(url)
  textureCache.set(url, tex)
  return tex
}

// ─── 將 MaterialProperties 套用到 Three.js MeshStandardMaterial ──────────
function applyMaterialProps(
  mat: THREE.MeshStandardMaterial,
  props: MaterialProperties,
) {
  if (props.color !== undefined) mat.color.set(props.color)
  if (props.roughness !== undefined) mat.roughness = props.roughness
  if (props.metalness !== undefined) mat.metalness = props.metalness
  if (props.emissive !== undefined) mat.emissive.set(props.emissive)
  if (props.emissiveIntensity !== undefined) mat.emissiveIntensity = props.emissiveIntensity
  if (props.opacity !== undefined) mat.opacity = props.opacity
  if (props.transparent !== undefined) mat.transparent = props.transparent
  if (props.wireframe !== undefined) mat.wireframe = props.wireframe
  if (props.side !== undefined) mat.side = props.side
  if (props.normalScale !== undefined)
    mat.normalScale.set(props.normalScale[0], props.normalScale[1])
  if (props.aoMapIntensity !== undefined) mat.aoMapIntensity = props.aoMapIntensity
  if (props.displacementScale !== undefined) mat.displacementScale = props.displacementScale
  if (props.displacementBias !== undefined) mat.displacementBias = props.displacementBias

  if (props.maps) {
    const { maps } = props
    const assign = (
      key: keyof typeof maps,
      setter: (t: THREE.Texture | null) => void,
      isSRGB = false,
    ) => {
      const entry = maps[key]
      if (entry === null) {
        setter(null)
      } else if (entry?.url) {
        const tex = loadTexture(entry.url)
        tex.colorSpace = isSRGB ? THREE.SRGBColorSpace : THREE.LinearSRGBColorSpace
        setter(tex)
      }
    }
    assign('map',            (t) => { mat.map = t },            true)
    assign('normalMap',      (t) => { mat.normalMap = t })
    assign('roughnessMap',   (t) => { mat.roughnessMap = t })
    assign('metalnessMap',   (t) => { mat.metalnessMap = t })
    assign('aoMap',          (t) => { mat.aoMap = t })
    assign('emissiveMap',    (t) => { mat.emissiveMap = t },    true)
    assign('displacementMap',(t) => { mat.displacementMap = t })
    assign('alphaMap',       (t) => {
      mat.alphaMap = t
      if (t) mat.transparent = true
    })
  }

  mat.needsUpdate = true
}

// ─── 從 Three.js MeshStandardMaterial 萃取屬性 ─────────────────────────────
function extractMaterialInfo(
  mat: THREE.MeshStandardMaterial,
  meshName: string,
): ExtractedMaterial {
  return {
    materialName: mat.name || meshName || 'Material',
    meshName,
    color: '#' + mat.color.getHexString(),
    roughness: mat.roughness,
    metalness: mat.metalness,
    emissive: '#' + mat.emissive.getHexString(),
    emissiveIntensity: mat.emissiveIntensity,
    opacity: mat.opacity,
    transparent: mat.transparent,
    wireframe: mat.wireframe,
    side: mat.side as 0 | 1 | 2,
    normalScaleX: mat.normalScale?.x ?? 1,
    normalScaleY: mat.normalScale?.y ?? 1,
    aoMapIntensity: mat.aoMapIntensity,
    displacementScale: mat.displacementScale,
    displacementBias: mat.displacementBias,
    existingMaps: {
      map: !!mat.map,
      normalMap: !!mat.normalMap,
      roughnessMap: !!mat.roughnessMap,
      metalnessMap: !!mat.metalnessMap,
      aoMap: !!mat.aoMap,
      emissiveMap: !!mat.emissiveMap,
      displacementMap: !!mat.displacementMap,
      alphaMap: !!mat.alphaMap,
    },
  }
}

function useGeometryEl(geometry: SceneObject['geometry']) {
  switch (geometry) {
    case 'sphere':
      return <sphereGeometry args={[0.5, 32, 32]} />
    case 'cylinder':
      return <cylinderGeometry args={[0.5, 0.5, 1, 32]} />
    case 'plane':
      return <planeGeometry args={[1, 1]} />
    default:
      return <boxGeometry args={[1, 1, 1]} />
  }
}

// ─── Asset（GLB）渲染元件 ────────────────────────────────────────────────────
function AssetMeshContent({
  obj,
  groupRef,
  onClick,
}: {
  obj: SceneObject
  groupRef: MutableRefObject<Group>
  onClick: (e: ThreeEvent<MouseEvent>) => void
}) {
  const asset = getAssetById(obj.assetId!)
  const { scene } = useGLTF(asset?.filePath ?? '')
  // 深層複製並獨立複製材質，避免多個實例共享 material 導致 render loop 凍結
  const clonedScene = useMemo(() => cloneWithMaterials(scene as THREE.Group), [scene])

  const { setExtractedMaterials, clearExtractedMaterials } = useMaterialStore()

  // ─── 萃取 GLB 材質資訊 ─────────────────────────────────────────────────
  useEffect(() => {
    const materials: ExtractedMaterial[] = []
    const seen = new Set<string>()
    clonedScene.traverse((node) => {
      if (!(node instanceof THREE.Mesh)) return
      const matArray = Array.isArray(node.material) ? node.material : [node.material]
      matArray.forEach((mat) => {
        if (!(mat instanceof THREE.MeshStandardMaterial)) return
        const key = mat.name || node.name
        if (seen.has(key)) return
        seen.add(key)
        materials.push(extractMaterialInfo(mat, node.name))
      })
    })
    setExtractedMaterials(obj.id, materials)
    return () => clearExtractedMaterials(obj.id)
  }, [clonedScene]) // eslint-disable-line react-hooks/exhaustive-deps

  // ─── 套用 materialOverrides ─────────────────────────────────────────────
  useEffect(() => {
    if (!obj.materialOverrides) return
    clonedScene.traverse((node) => {
      if (!(node instanceof THREE.Mesh)) return
      const matArray = Array.isArray(node.material) ? node.material : [node.material]
      matArray.forEach((mat) => {
        if (!(mat instanceof THREE.MeshStandardMaterial)) return
        const allProps = obj.materialOverrides!['__all__']
        if (allProps) applyMaterialProps(mat, allProps)
        const namedProps =
          obj.materialOverrides![mat.name] ??
          obj.materialOverrides![node.name]
        if (namedProps) applyMaterialProps(mat, namedProps)
      })
    })
  }, [obj.materialOverrides, clonedScene]) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <group ref={groupRef} onClick={onClick}>
      <primitive object={clonedScene} castShadow receiveShadow />
    </group>
  )
}

function SceneObjectMesh({ obj, readonly = false }: { obj: SceneObject; readonly?: boolean }) {
  const meshRef = useRef<Mesh>(null) as MutableRefObject<Mesh>
  const groupRef = useRef<Group>(null) as MutableRefObject<Group>
  const baseGroupRef = useRef<THREE.Group>(null) as MutableRefObject<THREE.Group>
  const animGroupRef = useRef<THREE.Group>(null) as MutableRefObject<THREE.Group>
  const isDragging = useRef(false)
  const isAsset = obj.source === 'asset'
  const animDataRef = useRef<AnimationTemplateData | null>(null)
  const elapsedRef  = useRef(0)
  // 追蹤實際 Three.js Group 是否已掛載，避免 TransformControls 在 null ref 上呼叫 updateMatrixWorld
  const [attachTarget, setAttachTarget] = useState<THREE.Group | null>(null)

  const { selectedId, selectObject, updateObject, transformMode, transformSpace, setIsTransforming } =
    useSceneStore()
  const isSelected = selectedId === obj.id

  // TransformControls 統一掛在 baseGroupRef（不論 primitive 或 asset）
  const activeRef = baseGroupRef

  // ─── 當外部（屬性面板）修改數值時，imperatively 同步進 mesh/group ───
  useEffect(() => {
    if (!isDragging.current && activeRef.current) {
      activeRef.current.position.set(...obj.position)
      activeRef.current.rotation.order = 'XYZ'
      activeRef.current.rotation.set(...obj.rotation)
      activeRef.current.scale.set(...obj.scale)
    }
  }, [obj.position, obj.rotation, obj.scale]) // eslint-disable-line react-hooks/exhaustive-deps

  // ─── Gizmo 拖曳中：即時同步到 store（不推歷史）───
  const handleObjectChange = useCallback(() => {
    if (!activeRef.current) return
    const { position: p, rotation: r, scale: s } = activeRef.current
    // 強制 XYZ Euler 順序，確保讀回的角度與設定一致
    r.order = 'XYZ'
    updateObject(obj.id, {
      position: [p.x, p.y, p.z],
      rotation: [r.x, r.y, r.z],
      scale: [s.x, s.y, s.z],
    })
  }, [obj.id, updateObject]) // eslint-disable-line react-hooks/exhaustive-deps

  // ─── 拖曳開始 / 結束 ───
  const handleMouseDown = useCallback(() => {
    isDragging.current = true
    setIsTransforming(true)
  }, [setIsTransforming])

  const handleMouseUp = useCallback(() => {
    isDragging.current = false
    setIsTransforming(false)
    // 拖曳結束後推一筆 undo 歷史
    if (activeRef.current) {
      const { position: p, rotation: r, scale: s } = activeRef.current
      // 強制 XYZ Euler 順序，確保儲存的角度與拖曳中一致
      r.order = 'XYZ'
      updateObject(
        obj.id,
        {
          position: [p.x, p.y, p.z],
          rotation: [r.x, r.y, r.z],
          scale: [s.x, s.y, s.z],
        },
        true, // pushHistory
      )
    }
  }, [obj.id, updateObject, setIsTransforming]) // eslint-disable-line react-hooks/exhaustive-deps

  const handleClick = useCallback(
    (e: ThreeEvent<MouseEvent>) => {
      if (readonly) return
      e.stopPropagation()
      selectObject(obj.id)
    },
    [obj.id, selectObject, readonly],
  )

  const geoEl = useGeometryEl(obj.geometry)

  // 简县：獨立粒子物件 — 只需位置 + TransformControls + ParticleEffect
  if (obj.source === 'particle') {
    return (
      <>
        {!readonly && isSelected && attachTarget && (
          <TransformControls
            object={attachTarget}
            mode={transformMode}
            space={transformSpace}
            onObjectChange={handleObjectChange}
            onMouseDown={handleMouseDown}
            onMouseUp={handleMouseUp}
          />
        )}
        <group
          ref={(node) => { baseGroupRef.current = node as THREE.Group; setAttachTarget(node) }}
          visible={obj.visible}
          onClick={handleClick}
          userData={{ isParticle: true }}
        >
          {/* 可選取的透明球，方便在空場景中點擊選取 */}
          <mesh>
            <sphereGeometry args={[0.08, 12, 12]} />
            <meshBasicMaterial
              color={isSelected ? '#a78bfa' : '#ffffff'}
              transparent
              opacity={isSelected ? 0.6 : 0.2}
              depthWrite={false}
            />
          </mesh>
          {obj.particleTemplateId && <ParticleEffect templateId={obj.particleTemplateId} particleParams={obj.particleParams} />}
        </group>
      </>
    )
  }

  useEffect(() => {
    if (isAsset || !meshRef.current) return
    const mat = (meshRef.current as Mesh).material
    if (!Array.isArray(mat) && mat instanceof THREE.MeshStandardMaterial) {
      mat.color.set(obj.color)
      if (obj.materialProps) applyMaterialProps(mat, obj.materialProps)
      mat.needsUpdate = true
    }
  }, [obj.color, obj.materialProps, isAsset])

  // ─── 載入物件動畫模板 ─────────────────────────────────────────────────────
  useEffect(() => {
    const animId = obj.animation?.objectAnimation
    if (!animId) {
      animDataRef.current = null
      elapsedRef.current  = 0
      return
    }
    loadAnimationIndex()
      .then((idx) => {
        const entry = idx.animations.find((a) => a.id === animId)
        if (!entry) return null
        return fetch(entry.file).then((r) => r.json())
      })
      .then((data) => {
        if (data) {
          animDataRef.current = data as AnimationTemplateData
          elapsedRef.current  = 0
        }
      })
      .catch(console.error)
  }, [obj.animation?.objectAnimation])

  // ─── 動畫播放 ─────────────────────────────────────────────────────────────
  useFrame((_, delta) => {
    if (!animGroupRef.current) return
    const data = animDataRef.current
    if (!data) {
      // 無動畫時確保 animGroup 維持 identity
      animGroupRef.current.position.set(0, 0, 0)
      animGroupRef.current.rotation.set(0, 0, 0)
      animGroupRef.current.scale.set(1, 1, 1)
      return
    }

    const speed = obj.animation?.animationParams?.speed ?? 1
    elapsedRef.current += delta * speed
    const loopOverride = obj.animation?.animationParams?.loop
    const loopEnabled = loopOverride !== undefined ? loopOverride : data.settings.loop
    const { duration } = data.settings
    let t = elapsedRef.current / duration
    if (loopEnabled) t = t % 1
    else             t = Math.min(t, 1)

    const r = evaluateKeyframes(data.keyframes, t)
    const D = Math.PI / 180

    animGroupRef.current.position.set(
      r.position ? r.position[0] : 0,
      r.position ? r.position[1] : 0,
      r.position ? r.position[2] : 0,
    )
    animGroupRef.current.rotation.set(
      r.rotation ? r.rotation[0] * D : 0,
      r.rotation ? r.rotation[1] * D : 0,
      r.rotation ? r.rotation[2] * D : 0,
    )
    animGroupRef.current.scale.set(
      r.scale ? r.scale[0] : 1,
      r.scale ? r.scale[1] : 1,
      r.scale ? r.scale[2] : 1,
    )
  })

  return (
    <>
      {!readonly && isSelected && attachTarget && (
        <TransformControls
          object={attachTarget}
          mode={transformMode}
          space={transformSpace}
          onObjectChange={handleObjectChange}
          onMouseDown={handleMouseDown}
          onMouseUp={handleMouseUp}
        />
      )}

      {/* baseGroupRef: 基礎變換（位置/旋轉/縮放），TransformControls 的目標 */}
      <group
        ref={(node) => { baseGroupRef.current = node as THREE.Group; setAttachTarget(node) }}
        position={obj.position}
        rotation={obj.rotation}
        scale={obj.scale}
        visible={obj.visible}
      >
        {/* animGroupRef: 動畫位移偏移層（不污染基礎變換）。name 供 GLTFExporter 識別以重置 identity */}
        <group ref={animGroupRef} name="__anim_offset__">
          {isAsset ? (
            <Suspense fallback={null}>
              <AssetMeshContent
                obj={obj}
                groupRef={groupRef}
                onClick={handleClick}
              />
            </Suspense>
          ) : (
            <mesh
              ref={meshRef}
              castShadow
              receiveShadow
              onClick={handleClick}
            >
              {geoEl}
              <meshStandardMaterial
                color={obj.color}
                roughness={obj.materialProps?.roughness ?? 0.5}
                metalness={obj.materialProps?.metalness ?? 0}
                opacity={obj.materialProps?.opacity ?? 1}
                transparent={obj.materialProps?.transparent ?? false}
                wireframe={obj.materialProps?.wireframe ?? false}
                side={obj.materialProps?.side ?? THREE.FrontSide}
              />
            </mesh>
          )}
        </group>

        {/* 粒子效果：附加在物件上（跟著物件移動） */}
        {obj.animation?.particleEffect && (
          <ParticleEffect templateId={obj.animation.particleEffect} particleParams={obj.animation.particleParams} />
        )}
      </group>
    </>
  )
}

export default function SceneObjects({ readonly = false }: { readonly?: boolean }) {
  const { objects, selectObject } = useSceneStore()
  const { invalidate } = useThree()
  const userGroupRef = useRef<THREE.Group>(null)

  // 當物件數量變動（新增/複製/刪除）時強制刷新 Canvas
  useEffect(() => {
    invalidate()
  }, [objects.length, invalidate])

  // 將 userObjectsGroup 登記到全域 registry，供 GLTFExporter 使用
  useEffect(() => {
    registerUserObjectsGroup(userGroupRef.current)
    return () => { registerUserObjectsGroup(null) }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <>
      {/* 點擊空白處取消選取（不加入匯出群組，AR readonly 模式略過） */}
      {!readonly && (
        <mesh visible={false} position={[0, 0, 0]} onClick={() => selectObject(null)}>
          <planeGeometry args={[1000, 1000]} />
        </mesh>
      )}

      {/* 使用者新增的場景物件群組（GLTFExporter 的匯出根節點） */}
      <group ref={userGroupRef} name="__user_objects__">
        {objects.map((obj) => (
          <SceneObjectMesh key={obj.id} obj={obj} readonly={readonly} />
        ))}
      </group>
    </>
  )
}
