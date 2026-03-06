import { useState, useEffect } from 'react'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Typography from '@mui/material/Typography'
import TextField from '@mui/material/TextField'
import InputAdornment from '@mui/material/InputAdornment'
import CircularProgress from '@mui/material/CircularProgress'
import Alert from '@mui/material/Alert'
import Dialog from '../ui/Dialog'

interface Props {
  open: boolean
  defaultName?: string
  isExporting?: boolean
  exportError?: string | null
  onConfirm: (filename: string) => void
  onCancel: () => void
}

export default function ExportDialog({
  open,
  defaultName = 'scene',
  isExporting = false,
  exportError = null,
  onConfirm,
  onCancel,
}: Props) {
  const [name, setName] = useState(defaultName)
  useEffect(() => { if (open) setName(defaultName) }, [open, defaultName])

  const handleSubmit = () => {
    const trimmed = name.trim()
    if (!trimmed || isExporting) return
    onConfirm(trimmed)
  }

  return (
    <Dialog open={open} title="匯出 AR 場景" onClose={isExporting ? undefined : onCancel}>
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 0.5 }}>
        <Typography variant="body2" sx={{ color: 'text.secondary' }}>
          場景將匯出為 <Box component="span" sx={{ fontFamily: 'monospace', color: 'primary.light' }}>.glb</Box> 格式，可直接用於 AR 應用程式。
        </Typography>

        <Alert severity="warning" sx={{ py: 0.5, fontSize: '0.78rem' }}>
          ⚠️ 輸出 GLB 檔案時須注意：<br />
          • 物件不能有<strong>動畫設定</strong>，否則模型可能無法正常顯示<br />
          • <strong>粒子效果</strong>不會輸出至 GLB 檔案
        </Alert>

        <TextField
          autoFocus fullWidth size="small"
          value={name}
          disabled={isExporting}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') handleSubmit() }}
          placeholder="輸入檔案名稱…"
          slotProps={{ input: { endAdornment: <InputAdornment position="end">.glb</InputAdornment> } }}
        />

        {/* 錯誤訊息 */}
        {exportError && (
          <Alert severity="error" sx={{ py: 0.5 }}>
            {exportError}
          </Alert>
        )}

        <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 1, alignItems: 'center' }}>
          {isExporting && (
            <Typography variant="caption" sx={{ color: 'text.secondary', mr: 1 }}>
              匯出中…
            </Typography>
          )}
          <Button
            variant="outlined" size="small"
            onClick={onCancel}
            disabled={isExporting}
            sx={{ borderColor: 'divider', color: 'text.secondary', '&:hover': { borderColor: 'primary.main' } }}
          >
            取消
          </Button>
          <Button
            variant="contained" size="small" color="primary"
            onClick={handleSubmit}
            disabled={!name.trim() || isExporting}
            startIcon={isExporting ? <CircularProgress size={14} color="inherit" /> : undefined}
          >
            {isExporting ? '匯出中…' : '📤 匯出'}
          </Button>
        </Box>
      </Box>
    </Dialog>
  )
}
