import Slider from '@mui/material/Slider'
import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import Button from '@mui/material/Button'

export type ARPhase = 'placing' | 'placed'

interface ARHudProps {
  phase: ARPhase
  arScale: number
  /** 是否有偵測到地面（控制是否顯示「點擊放置」提示） */
  hasHit: boolean
  onExit: () => void
  onReplace: () => void
  onScaleChange: (value: number) => void
}

export default function ARHud({
  phase,
  arScale,
  hasHit,
  onExit,
  onReplace,
  onScaleChange,
}: ARHudProps) {
  return (
    <Box
      id="ar-hud"
      sx={{
        position: 'fixed',
        inset: 0,
        pointerEvents: 'none',
        zIndex: 9999,
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      {/* ── 右上角：退出按鈕 ─────────────────────────── */}
      <Box
        sx={{
          display: 'flex',
          justifyContent: 'flex-end',
          p: 2,
          pointerEvents: 'auto',
        }}
      >
        <Box
          onClick={onExit}
          sx={{
            width: 44,
            height: 44,
            borderRadius: '50%',
            bgcolor: 'rgba(13,12,26,0.75)',
            border: '1.5px solid rgba(255,255,255,0.25)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            fontSize: '1.1rem',
            color: '#fff',
            backdropFilter: 'blur(8px)',
            transition: 'background-color 0.2s',
            userSelect: 'none',
            '&:active': { bgcolor: 'rgba(248,113,113,0.5)' },
          }}
        >
          ✕
        </Box>
      </Box>

      {/* ── 中間彈性空間 ─────────────────────────────── */}
      <Box sx={{ flex: 1 }} />

      {/* ── 底部區塊 ─────────────────────────────────── */}
      <Box
        sx={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 1.5,
          px: 3,
          pb: 4,
        }}
      >
        {phase === 'placing' ? (
          /* ─ Placing 階段 ─ */
          <Box
            sx={{
              px: 2.5, py: 1.2,
              bgcolor: 'rgba(13,12,26,0.75)',
              border: '1px solid rgba(255,255,255,0.15)',
              borderRadius: 2.5,
              backdropFilter: 'blur(8px)',
              textAlign: 'center',
            }}
          >
            <Typography sx={{ fontSize: '0.85rem', color: '#fff', fontWeight: 600 }}>
              {hasHit ? '點擊地面放置場景' : '掃描地面中…'}
            </Typography>
            <Typography sx={{ fontSize: '0.72rem', color: 'rgba(255,255,255,0.55)', mt: 0.4 }}>
              {hasHit ? '將場景放置在偵測到的平面上' : '請將相機對準地面或桌面'}
            </Typography>
          </Box>
        ) : (
          /* ─ Placed 階段 ─ */
          <Box
            sx={{
              width: '100%',
              maxWidth: 320,
              px: 2.5, py: 2,
              bgcolor: 'rgba(13,12,26,0.8)',
              border: '1px solid rgba(255,255,255,0.15)',
              borderRadius: 2.5,
              backdropFilter: 'blur(8px)',
              pointerEvents: 'auto',
            }}
          >
            {/* 縮放滑桿 */}
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 1.5 }}>
              <Typography sx={{ fontSize: '0.75rem', color: 'rgba(255,255,255,0.7)', whiteSpace: 'nowrap', minWidth: 28 }}>
                縮放
              </Typography>
              <Slider
                value={arScale}
                min={0.1}
                max={2}
                step={0.05}
                onChange={(_, v) => onScaleChange(v as number)}
                size="small"
                sx={{
                  flex: 1,
                  color: '#f59e0b',
                  '& .MuiSlider-thumb': {
                    width: 16, height: 16,
                    '&:hover, &.Mui-focusVisible': { boxShadow: '0 0 0 6px rgba(245,158,11,0.25)' },
                  },
                  '& .MuiSlider-rail': { opacity: 0.3 },
                }}
              />
              <Typography sx={{ fontSize: '0.75rem', color: '#f59e0b', minWidth: 36, textAlign: 'right', fontFamily: 'monospace' }}>
                {arScale.toFixed(2)}×
              </Typography>
            </Box>

            {/* 重新放置按鈕 */}
            <Button
              fullWidth
              variant="outlined"
              onClick={onReplace}
              size="small"
              sx={{
                borderColor: 'rgba(255,255,255,0.25)',
                color: 'rgba(255,255,255,0.8)',
                fontSize: '0.78rem',
                py: 0.75,
                borderRadius: 1.5,
                backdropFilter: 'blur(4px)',
                '&:hover': {
                  borderColor: '#f59e0b',
                  color: '#f59e0b',
                  bgcolor: 'rgba(245,158,11,0.08)',
                },
              }}
            >
              ⊕ 重新放置
            </Button>
          </Box>
        )}
      </Box>
    </Box>
  )
}
