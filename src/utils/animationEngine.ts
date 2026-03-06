// ─── Easing ──────────────────────────────────────────────────────────────────

export type EasingType = 'linear' | 'easeIn' | 'easeOut' | 'easeInOut'

function applyEasing(t: number, easing: EasingType): number {
  switch (easing) {
    case 'easeIn':    return t * t
    case 'easeOut':   return t * (2 - t)
    case 'easeInOut': return t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t
    default:          return t
  }
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t
}

// ─── Types ────────────────────────────────────────────────────────────────────

export interface Vec3 { x: number; y: number; z: number }

export interface KeyframeProperties {
  position?: Vec3
  rotation?: Vec3  // degrees (offset from rest pose)
  scale?: Vec3     // multiplier from rest pose (1 = no change)
  opacity?: number
}

export interface Keyframe {
  time: number              // 0–1 normalized
  properties: KeyframeProperties
  easing: EasingType
}

export interface AnimationSettings {
  duration: number          // seconds
  loop: boolean
  autoPlay: boolean
}

export interface AnimationTemplateData {
  id: string
  name: string
  type: 'object_animation' | 'particle_effect'
  keyframes: Keyframe[]
  settings: AnimationSettings
}

export interface EvaluatedFrame {
  position?: [number, number, number]
  rotation?: [number, number, number]  // degrees
  scale?: [number, number, number]
  opacity?: number
}

// ─── Evaluation ──────────────────────────────────────────────────────────────

/** 根據正規化時間 t (0–1) 對 keyframes 進行插值 */
export function evaluateKeyframes(
  keyframes: Keyframe[],
  t: number,
): EvaluatedFrame {
  if (!keyframes || keyframes.length === 0) return {}

  if (keyframes.length === 1) {
    const p = keyframes[0].properties
    return {
      position: p.position ? [p.position.x, p.position.y, p.position.z] : undefined,
      rotation: p.rotation ? [p.rotation.x, p.rotation.y, p.rotation.z] : undefined,
      scale:    p.scale    ? [p.scale.x,    p.scale.y,    p.scale.z]    : undefined,
      opacity:  p.opacity,
    }
  }

  // 找到當前時間所在的 keyframe 區間
  let prev = keyframes[0]
  let next = keyframes[keyframes.length - 1]

  for (let i = 0; i < keyframes.length - 1; i++) {
    if (t >= keyframes[i].time && t <= keyframes[i + 1].time) {
      prev = keyframes[i]
      next = keyframes[i + 1]
      break
    }
  }

  const dt = next.time - prev.time
  let alpha = dt === 0 ? 0 : (t - prev.time) / dt
  alpha = Math.max(0, Math.min(1, alpha))
  alpha = applyEasing(alpha, prev.easing)

  const pp = prev.properties
  const np = next.properties
  const result: EvaluatedFrame = {}

  if (pp.position || np.position) {
    const a = pp.position ?? { x: 0, y: 0, z: 0 }
    const b = np.position ?? a
    result.position = [lerp(a.x, b.x, alpha), lerp(a.y, b.y, alpha), lerp(a.z, b.z, alpha)]
  }
  if (pp.rotation || np.rotation) {
    const a = pp.rotation ?? { x: 0, y: 0, z: 0 }
    const b = np.rotation ?? a
    result.rotation = [lerp(a.x, b.x, alpha), lerp(a.y, b.y, alpha), lerp(a.z, b.z, alpha)]
  }
  if (pp.scale || np.scale) {
    const a = pp.scale ?? { x: 1, y: 1, z: 1 }
    const b = np.scale ?? a
    result.scale = [lerp(a.x, b.x, alpha), lerp(a.y, b.y, alpha), lerp(a.z, b.z, alpha)]
  }
  if (pp.opacity !== undefined || np.opacity !== undefined) {
    result.opacity = lerp(pp.opacity ?? 1, np.opacity ?? 1, alpha)
  }

  return result
}
