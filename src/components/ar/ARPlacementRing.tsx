import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

/**
 * AR 地面放置指示圓圈（Reticle）
 *
 * 父層 (ARPreview) 拿到 groupRef，在 useFrame 裡直接把
 * hit-test pose matrix 寫入 groupRef.current.matrix，
 * 不需要每幀觸發 React re-render。
 */
export default function ARPlacementRing({
  groupRef,
  visible,
}: {
  groupRef: React.RefObject<THREE.Group>
  visible: boolean
}) {
  const ringRef = useRef<THREE.Mesh>(null)

  // 脈動動畫：scale 0.9 ↔ 1.1
  useFrame((_) => {
    if (!ringRef.current || !visible) return
    const t = performance.now() * 0.002
    const s = 0.9 + Math.sin(t) * 0.1
    ringRef.current.scale.setScalar(s)
  })

  return (
    <group
      ref={groupRef as React.RefObject<THREE.Group>}
      visible={visible}
      matrixAutoUpdate={false}
    >
      {/* 主圓圈 */}
      <mesh ref={ringRef} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.12, 0.18, 48]} />
        <meshBasicMaterial
          color="#ffffff"
          side={THREE.DoubleSide}
          transparent
          opacity={0.85}
          depthWrite={false}
        />
      </mesh>

      {/* 中心小點 */}
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.025, 24]} />
        <meshBasicMaterial
          color="#f59e0b"
          transparent
          opacity={0.9}
          depthWrite={false}
        />
      </mesh>
    </group>
  )
}
