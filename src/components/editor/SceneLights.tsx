import type { SceneLight } from '../../types/scene'

interface Props {
  light: SceneLight
}

export default function SceneLights({ light }: Props) {
  return (
    <>
      <ambientLight intensity={light.ambientIntensity} />
      <directionalLight
        intensity={light.directionalIntensity}
        position={light.directionalPosition}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-near={0.1}
        shadow-camera-far={100}
        shadow-camera-left={-20}
        shadow-camera-right={20}
        shadow-camera-top={20}
        shadow-camera-bottom={-20}
      />
    </>
  )
}
