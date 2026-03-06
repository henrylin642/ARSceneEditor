import { useRef, useState, useEffect } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import {
  OrbitControls,
  Grid,
  GizmoHelper,
  GizmoViewport,
  Html,
} from '@react-three/drei'
import { useSceneStore } from '../../store/sceneStore'
import SceneObjects from './SceneObjects'
import SceneLights from './SceneLights'
import PointCloudLayer from './PointCloudLayer'
import { registerScene } from '../../utils/sceneRegistry'

// ─── Scene Registrar：將 Three.js scene / renderer 登記到全域 registry ────────
function SceneRegistrar() {
  const { scene, gl } = useThree()
  useEffect(() => {
    registerScene(scene, gl)
  }, [scene, gl])
  return null
}

// ─── FPS 計數器（在 Canvas 內部執行，精確量測 Three.js 渲染頻率）────────────
function FpsCounter() {
  const [fps, setFps] = useState(0)
  const frameCount = useRef(0)
  const lastTime = useRef(performance.now())

  useFrame(() => {
    frameCount.current++
    const now = performance.now()
    const elapsed = now - lastTime.current
    if (elapsed >= 500) {                          // 每 0.5 秒更新一次顯示
      setFps(Math.round((frameCount.current / elapsed) * 1000))
      frameCount.current = 0
      lastTime.current = now
    }
  })

  return (
    <Html
      style={{ pointerEvents: 'none' }}
      position={[-0.5, 0.5, 0]}           // dummy position；transform 由 calculatePosition 覆蓋
      calculatePosition={() => [12, 12]}  // 固定在 canvas 左上角 (x=12, y=12)
      zIndexRange={[100, 0]}
    >
      <div
        style={{
          fontFamily: 'monospace',
          fontSize: '12px',
          fontWeight: 'bold',
          color: fps < 30 ? '#f87171' : fps < 50 ? '#fbbf24' : '#4ade80',
          background: 'rgba(0,0,0,0.45)',
          padding: '2px 7px',
          borderRadius: '4px',
          userSelect: 'none',
          whiteSpace: 'nowrap',
        }}
      >
        {fps} FPS
      </div>
    </Html>
  )
}

export default function Viewport() {
  const light = useSceneStore((s) => s.light)
  const isTransforming = useSceneStore((s) => s.isTransforming)
  const bgColor = light.backgroundColor ?? '#08070f'

  return (
    <div style={{ width: '100%', height: '100%', backgroundColor: bgColor }}>
      <Canvas
        shadows
        camera={{ position: [5, 5, 5], fov: 60, near: 0.1, far: 1000 }}
        gl={{ antialias: true }}
        style={{ background: 'transparent' }}
      >
        {/* 登記 Three.js scene / renderer（供 GLTFExporter 使用） */}
        <SceneRegistrar />

        {/* 燈光 */}
        <SceneLights light={light} />

        {/* 點雲參照層（不可選取，作為空間背景） */}
        <PointCloudLayer />

        {/* FPS 計數器：左上角 */}
        <FpsCounter />

        {/* 場景物件 */}
        <SceneObjects />

        {/* 參考格線 */}
        <Grid
          renderOrder={-1}
          position={[0, 0, 0]}
          infiniteGrid
          cellSize={1}
          cellThickness={0.5}
          sectionSize={5}
          sectionThickness={1}
          cellColor="#1e1a3e"
          sectionColor="#2d2b5e"
          fadeDistance={50}
          fadeStrength={1}
        />

        {/* 軌道控制：拖曳 Gizmo 時停用，避免衝突 */}
        <OrbitControls makeDefault enabled={!isTransforming} />

        {/* 視角指示器：右上角，永遠顯示 */}
        <GizmoHelper alignment="top-right" margin={[80, 80]}>
          <GizmoViewport
            axisColors={['#f59e0b', '#4ade80', '#60a5fa']}
            labelColor="white"
          />
        </GizmoHelper>
      </Canvas>
    </div>
  )
}
