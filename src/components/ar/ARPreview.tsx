import { useCallback, useEffect, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import CircularProgress from '@mui/material/CircularProgress'
import { useSceneStore } from '../../store/sceneStore'
import SceneLights from '../editor/SceneLights'
import SceneObjects from '../editor/SceneObjects'
import ARPlacementRing from './ARPlacementRing'
import ARHud, { type ARPhase } from './ARHud'

// ─── 共用 Props ──────────────────────────────────────────────────────

interface ARSceneProps {
  phase: ARPhase
  arScale: number
  onPhaseChange: (p: ARPhase) => void
  onHasHitChange: (v: boolean) => void
  onExit: () => void
}

// ─── ARXrScene：真實 WebXR AR（Android Chrome / ARCore）─────────────────

function ARXrScene({ phase, arScale, onPhaseChange, onHasHitChange, onExit }: ARSceneProps) {
  const { gl: renderer } = useThree()
  const light = useSceneStore((s) => s.light)

  // XRHitTestSource：requestSession 後取得，存入 ref 避免 React 依賴
  const hitTestSourceRef = useRef<XRHitTestSource | null>(null)
  // Reticle 的 THREE.Group ref，每幀直接寫入 matrix（不觸發 React re-render）
  const reticleGroupRef = useRef<THREE.Group>(null)
  // 追蹤 hit 狀態的前一個值，僅在改變時通知父層
  const prevHasHitRef = useRef(false)

  // 已放置的世界座標 [x, y, z]
  const [placedPosition, setPlacedPosition] = useState<[number, number, number] | null>(null)

  // phase ref：供 select event closure 使用，避免 stale closure
  const phaseRef = useRef<ARPhase>(phase)
  useEffect(() => { phaseRef.current = phase }, [phase])

  // phase 切回 'placing' 時清除已放置狀態
  useEffect(() => {
    if (phase === 'placing') setPlacedPosition(null)
  }, [phase])

  // ─── XR Session 初始化 ─────────────────────────────────────────────────
  useEffect(() => {
    renderer.xr.enabled = true
    renderer.setClearAlpha(0)

    if (!navigator.xr) {
      console.warn('[AR] WebXR Not Supported')
      onExit()
      return
    }

    const hudRoot = document.getElementById('ar-hud')

    navigator.xr
      .requestSession('immersive-ar', {
        requiredFeatures: ['hit-test'],
        optionalFeatures: ['dom-overlay', 'anchors'],
        ...( hudRoot ? { domOverlay: { root: hudRoot } } : {} ),
      } as XRSessionInit)
      .then(async (session) => {
        // 把 XRSession 交給 Three.js WebXR manager
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        await (renderer.xr as any).setSession(session)

        // session 結束時退出 AR 模式
        session.addEventListener('end', () => {
          hitTestSourceRef.current = null
          onExit()
        })

        // 建立 hit-test source（用 viewer space，即鏡頭中心射線）
        try {
          const viewerSpace = await session.requestReferenceSpace('viewer')
          const src = await (session as any).requestHitTestSource({ space: viewerSpace })
          hitTestSourceRef.current = src
        } catch (e) {
          console.warn('[AR] Hit-test source unavailable:', e)
        }

        // select（點擊/tap）→ 放置場景到 reticle 位置
        session.addEventListener('select', () => {
          if (phaseRef.current !== 'placing') return
          if (!reticleGroupRef.current || !prevHasHitRef.current) return
          const { elements: e } = reticleGroupRef.current.matrix
          // column-major：第 4 欄 = index 12, 13, 14
          setPlacedPosition([e[12], e[13], e[14]])
          onPhaseChange('placed')
        })
      })
      .catch((err) => {
        console.error('[AR] requestSession failed:', err)
        onExit()
      })

    return () => {
      renderer.xr.getSession()?.end().catch(() => {})
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // ─── 每幀：更新 reticle 位置 ────────────────────────────────────────────
  useFrame(() => {
    const frame = renderer.xr.getFrame()
    const src = hitTestSourceRef.current

    if (!frame || !src || !reticleGroupRef.current) {
      if (prevHasHitRef.current) {
        prevHasHitRef.current = false
        onHasHitChange(false)
      }
      return
    }

    const results = frame.getHitTestResults(src)
    const hasHit = results.length > 0

    if (hasHit !== prevHasHitRef.current) {
      prevHasHitRef.current = hasHit
      onHasHitChange(hasHit)
    }

    if (hasHit) {
      const refSpace = renderer.xr.getReferenceSpace()
      if (!refSpace) return
      const pose = results[0].getPose(refSpace)
      if (pose) {
        reticleGroupRef.current.matrix.fromArray(pose.transform.matrix as Float32Array)
      }
    }
  })

  return (
    <>
      {/* 場景燈光 */}
      <SceneLights light={light} />

      {/* 地面 Reticle（尋找平面時顯示） */}
      <ARPlacementRing
        groupRef={reticleGroupRef}
        visible={phase === 'placing'}
      />

      {/* 已放置的場景群組 */}
      {placedPosition && (
        <group position={placedPosition} scale={arScale}>
          <SceneObjects readonly />
        </group>
      )}
    </>
  )
}

// ─── ARWebcamScene：Webcam 模擬 AR（桌機開發測試用）────────────────────────
//
// 相機視角：從 [0,0,0] 朝 -Z 看
// Reticle 固定在 [0, -0.6, -2.0]（模擬距離 2m 前方的地面）
// 點擊 Reticle 附近不可見平面 → 觸發放置

const WEBCAM_RETICLE_POS: [number, number, number] = [0, -0.6, -2.0]

function ARWebcamScene({ phase, arScale, onPhaseChange, onHasHitChange }: Omit<ARSceneProps, 'onExit'>) {
  const light = useSceneStore((s) => s.light)
  const reticleGroupRef = useRef<THREE.Group>(null)
  const [placedPosition, setPlacedPosition] = useState<[number, number, number] | null>(null)

  const phaseRef = useRef<ARPhase>(phase)
  useEffect(() => { phaseRef.current = phase }, [phase])

  // Webcam 模式開始後立即通知「已有 hit」（固定 Reticle 永遠存在）
  useEffect(() => { onHasHitChange(true) }, [onHasHitChange])

  useEffect(() => {
    if (phase === 'placing') setPlacedPosition(null)
  }, [phase])

  // 固定 Reticle matrix
  useFrame(() => {
    if (!reticleGroupRef.current) return
    reticleGroupRef.current.matrix.identity()
    reticleGroupRef.current.matrix.setPosition(...WEBCAM_RETICLE_POS)
  })

  const handlePlace = useCallback(() => {
    if (phaseRef.current !== 'placing') return
    setPlacedPosition(WEBCAM_RETICLE_POS)
    onPhaseChange('placed')
  }, [onPhaseChange])

  return (
    <>
      <SceneLights light={light} />
      <ARPlacementRing groupRef={reticleGroupRef} visible={phase === 'placing'} />

      {/* 點擊觸發放置的不可見平面 */}
      {phase === 'placing' && (
        <mesh
          position={WEBCAM_RETICLE_POS}
          rotation={[-Math.PI / 2, 0, 0]}
          onClick={(e) => { e.stopPropagation(); handlePlace() }}
        >
          <planeGeometry args={[20, 20]} />
          <meshBasicMaterial visible={false} side={THREE.DoubleSide} />
        </mesh>
      )}

      {placedPosition && (
        <group position={placedPosition} scale={arScale}>
          <SceneObjects readonly />
        </group>
      )}
    </>
  )
}

// ─── ARPreview：外層容器，自動偵測模式 ─────────────────────────────────────

type ARMode = 'detecting' | 'xr' | 'webcam'

export default function ARPreview({ onExit }: { onExit: () => void }) {
  const [mode,    setMode]    = useState<ARMode>('detecting')
  const [phase,   setPhase]   = useState<ARPhase>('placing')
  const [arScale, setArScale] = useState(0.5)
  const [hasHit,  setHasHit]  = useState(false)

  const videoRef   = useRef<HTMLVideoElement>(null)
  const streamRef  = useRef<MediaStream | null>(null)

  // 相機授權狀態
  type CamStatus = 'idle' | 'requesting' | 'granted' | 'denied' | 'error'
  const [camStatus, setCamStatus] = useState<CamStatus>('idle')
  const [camError,  setCamError]  = useState<string>('')

  // 偵測 WebXR 支援，決定模式
  useEffect(() => {
    if (!navigator.xr) { setMode('webcam'); return }
    navigator.xr.isSessionSupported('immersive-ar')
      .then((ok) => setMode(ok ? 'xr' : 'webcam'))
      .catch(() => setMode('webcam'))
  }, [])

  // Webcam 模式：取得相機授權並啟動串流（NotReadableError 自動重試）
  useEffect(() => {
    if (mode !== 'webcam') return

    let cancelled = false
    let retryTimer: ReturnType<typeof setTimeout> | null = null

    // 先停掉任何殘留的舊 stream，避免 NotReadableError
    streamRef.current?.getTracks().forEach((t) => t.stop())
    streamRef.current = null

    setCamStatus('requesting')

    const MAX_RETRIES = 3
    const RETRY_DELAY_MS = 800

    const startCamera = (attempt: number) => {
      navigator.mediaDevices
        .getUserMedia({
          video: {
            // 不鎖定 facingMode，讓桌機 webcam 也能正常取得
            width:  { ideal: 1280 },
            height: { ideal: 720 },
          },
          audio: false,
        })
        .then((stream) => {
          if (cancelled) {
            stream.getTracks().forEach((t) => t.stop())
            return
          }
          streamRef.current = stream
          setCamStatus('granted')
          // videoRef 可能尚未掛上 DOM，用 setTimeout 等下一個 tick 再 attach
          setTimeout(() => {
            if (videoRef.current) {
              videoRef.current.srcObject = stream
              videoRef.current.play().catch(() => {})
            }
          }, 0)
        })
        .catch((err: DOMException) => {
          if (cancelled) return
          console.error(`[AR Webcam] getUserMedia failed (attempt ${attempt}):`, err)

          if (err.name === 'NotReadableError' && attempt < MAX_RETRIES) {
            // 相機可能剛被釋放，稍後重試
            console.warn(`[AR Webcam] NotReadableError，${RETRY_DELAY_MS}ms 後重試 (${attempt}/${MAX_RETRIES})`)
            retryTimer = setTimeout(() => startCamera(attempt + 1), RETRY_DELAY_MS)
            return
          }

          if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
            setCamStatus('denied')
            setCamError('瀏覽器相機存取被拒絕，請在網址列允許相機權限後重試。')
          } else if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
            setCamStatus('error')
            setCamError('找不到相機裝置，請確認 Webcam 已正確連接。')
          } else if (err.name === 'NotReadableError') {
            setCamStatus('error')
            setCamError('相機已被其他程式使用，請關閉其他視訊程式後重試。')
          } else {
            setCamStatus('error')
            setCamError(`相機啟動失敗：${err.message || err.name}`)
          }
        })
    }

    startCamera(1)

    return () => {
      cancelled = true
      if (retryTimer) clearTimeout(retryTimer)
      streamRef.current?.getTracks().forEach((t) => t.stop())
      streamRef.current = null
    }
  }, [mode])

  // video 元素掛上 DOM 後，若 stream 已就緒則立即 attach（解決時序問題）
  const handleVideoRef = useCallback((el: HTMLVideoElement | null) => {
    (videoRef as React.MutableRefObject<HTMLVideoElement | null>).current = el
    if (el && streamRef.current) {
      el.srcObject = streamRef.current
      el.play().catch(() => {})
    }
  }, [])

  const handleExit = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop())
    streamRef.current = null
    onExit()
  }, [onExit])

  // 偵測中 Loading 畫面
  if (mode === 'detecting') {
    return (
      <Box sx={{
        position: 'fixed', inset: 0, zIndex: 1300,
        bgcolor: 'rgba(0,0,0,0.85)',
        display: 'flex', flexDirection: 'column',
        alignItems: 'center', justifyContent: 'center', gap: 2,
      }}>
        <CircularProgress size={36} sx={{ color: '#f59e0b' }} />
        <Typography sx={{ color: 'rgba(255,255,255,0.7)', fontSize: '0.85rem' }}>
          偵測 WebXR 支援中…
        </Typography>
      </Box>
    )
  }

  // Webcam 授權請求中畫面
  if (mode === 'webcam' && camStatus === 'requesting') {
    return (
      <Box sx={{
        position: 'fixed', inset: 0, zIndex: 1300,
        bgcolor: 'rgba(0,0,0,0.92)',
        display: 'flex', flexDirection: 'column',
        alignItems: 'center', justifyContent: 'center', gap: 2.5, px: 3,
      }}>
        <Box sx={{ fontSize: '2.5rem' }}>📷</Box>
        <Typography sx={{ color: '#fff', fontSize: '1rem', fontWeight: 700, textAlign: 'center' }}>
          需要相機權限
        </Typography>
        <Typography sx={{ color: 'rgba(255,255,255,0.6)', fontSize: '0.82rem', textAlign: 'center', maxWidth: 280 }}>
          請在瀏覽器彈出的授權視窗中點擊「允許」，以啟動 Webcam 模擬 AR 功能。
        </Typography>
        <CircularProgress size={24} sx={{ color: '#f59e0b', mt: 1 }} />
        <Box
          onClick={handleExit}
          sx={{
            mt: 1, px: 2.5, py: 0.8, cursor: 'pointer',
            border: '1px solid rgba(255,255,255,0.2)', borderRadius: 2,
            color: 'rgba(255,255,255,0.5)', fontSize: '0.78rem',
            '&:hover': { color: '#fff', borderColor: 'rgba(255,255,255,0.5)' },
          }}
        >
          取消
        </Box>
      </Box>
    )
  }

  // 相機授權被拒 / 錯誤畫面
  if (mode === 'webcam' && (camStatus === 'denied' || camStatus === 'error')) {
    return (
      <Box sx={{
        position: 'fixed', inset: 0, zIndex: 1300,
        bgcolor: 'rgba(0,0,0,0.92)',
        display: 'flex', flexDirection: 'column',
        alignItems: 'center', justifyContent: 'center', gap: 2.5, px: 3,
      }}>
        <Box sx={{ fontSize: '2.5rem' }}>{camStatus === 'denied' ? '🚫' : '⚠️'}</Box>
        <Typography sx={{ color: '#f87171', fontSize: '1rem', fontWeight: 700, textAlign: 'center' }}>
          {camStatus === 'denied' ? '相機權限被拒絕' : '相機啟動失敗'}
        </Typography>
        <Typography sx={{ color: 'rgba(255,255,255,0.6)', fontSize: '0.82rem', textAlign: 'center', maxWidth: 300 }}>
          {camError}
        </Typography>
        <Box
          onClick={handleExit}
          sx={{
            mt: 1, px: 3, py: 1, cursor: 'pointer',
            bgcolor: 'rgba(248,113,113,0.15)',
            border: '1px solid rgba(248,113,113,0.4)', borderRadius: 2,
            color: '#f87171', fontSize: '0.82rem', fontWeight: 600,
            '&:hover': { bgcolor: 'rgba(248,113,113,0.25)' },
          }}
        >
          關閉 AR 預覽
        </Box>
      </Box>
    )
  }

  return (
    <Box sx={{ position: 'fixed', inset: 0, zIndex: 1300, bgcolor: '#000' }}>

      {/* ── Webcam 背景影像 ── */}
      {mode === 'webcam' && (
        <>
          <video
            ref={handleVideoRef}
            autoPlay
            playsInline
            muted
            style={{
              position: 'absolute', inset: 0,
              width: '100%', height: '100%',
              objectFit: 'cover',
              // 桌機前鏡頭左右翻轉，符合鏡像直覺
              transform: 'scaleX(-1)',
              zIndex: 0,
            }}
          />
          {/* Webcam 模式標示 */}
          <Box sx={{
            position: 'absolute', top: 12, left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 2, pointerEvents: 'none',
            px: 1.5, py: 0.5,
            bgcolor: 'rgba(245,158,11,0.15)',
            border: '1px solid rgba(245,158,11,0.4)',
            borderRadius: 2, backdropFilter: 'blur(8px)',
          }}>
            <Typography sx={{ fontSize: '0.65rem', color: '#f59e0b', fontWeight: 700, letterSpacing: '0.08em' }}>
              📷 WEBCAM 模擬模式
            </Typography>
          </Box>
        </>
      )}

      {/* ── Three.js Canvas ── */}
      <Canvas
        gl={{ antialias: true, alpha: true }}
        onCreated={({ gl }) => {
          if (mode === 'xr') gl.xr.enabled = true
          gl.setClearAlpha(0)
        }}
        style={{
          position: 'absolute', inset: 0,
          width: '100%', height: '100%',
          background: 'transparent',
          zIndex: 1,
        }}
        camera={mode === 'webcam'
          ? { position: [0, 0, 0], fov: 70, near: 0.01, far: 200 }
          : { position: [0, 1.5, 0], near: 0.01, far: 200 }
        }
        frameloop="always"
      >
        {mode === 'xr' ? (
          <ARXrScene
            phase={phase}
            arScale={arScale}
            onPhaseChange={setPhase}
            onHasHitChange={setHasHit}
            onExit={handleExit}
          />
        ) : (
          <ARWebcamScene
            phase={phase}
            arScale={arScale}
            onPhaseChange={setPhase}
            onHasHitChange={setHasHit}
          />
        )}
      </Canvas>

      {/* ── DOM HUD ── */}
      <ARHud
        phase={phase}
        arScale={arScale}
        hasHit={hasHit}
        onExit={handleExit}
        onReplace={() => setPhase('placing')}
        onScaleChange={setArScale}
      />
    </Box>
  )
}
