import { useState, useEffect } from 'react'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import TextField from '@mui/material/TextField'
import Dialog from '../ui/Dialog'

interface Props {
  open: boolean
  title: string
  defaultName?: string
  confirmLabel?: string
  onConfirm: (name: string) => void
  onCancel: () => void
}

export default function SceneNameDialog({ open, title, defaultName = '', confirmLabel = '確認', onConfirm, onCancel }: Props) {
  const [name, setName] = useState(defaultName)
  useEffect(() => { if (open) setName(defaultName) }, [open, defaultName])

  const handleSubmit = () => {
    const trimmed = name.trim()
    if (!trimmed) return
    onConfirm(trimmed)
  }

  return (
    <Dialog open={open} title={title} onClose={onCancel}>
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 0.5 }}>
        <TextField
          autoFocus fullWidth size="small"
          value={name}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') handleSubmit() }}
          placeholder="輸入場景名稱…"
        />
        <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 1 }}>
          <Button variant="outlined" size="small" onClick={onCancel}
            sx={{ borderColor: 'divider', color: 'text.secondary', '&:hover': { borderColor: 'primary.main' } }}>
            取消
          </Button>
          <Button variant="contained" size="small" color="primary"
            onClick={handleSubmit} disabled={!name.trim()}>
            {confirmLabel}
          </Button>
        </Box>
      </Box>
    </Dialog>
  )
}
