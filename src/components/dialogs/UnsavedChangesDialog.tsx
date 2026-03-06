import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Typography from '@mui/material/Typography'
import Dialog from '../ui/Dialog'

interface Props {
  open: boolean
  sceneName: string
  onSave: () => void
  onDiscard: () => void
  onCancel: () => void
}

export default function UnsavedChangesDialog({ open, sceneName, onSave, onDiscard, onCancel }: Props) {
  return (
    <Dialog open={open} title="有未儲存的變更" onClose={onCancel}>
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 0.5 }}>
        <Typography variant="body2" sx={{ color: 'text.secondary', lineHeight: 1.7 }}>
          場景「<Box component="span" sx={{ fontWeight: 600, color: 'text.primary' }}>{sceneName || '未命名場景'}</Box>」有未儲存的變更，
          是否要在離開前儲存？
        </Typography>
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
          <Button fullWidth variant="contained" color="primary" onClick={onSave}>
            💾 儲存後繼續
          </Button>
          <Button fullWidth variant="outlined" onClick={onDiscard}
            sx={{ borderColor: 'warning.main', color: 'warning.main', '&:hover': { bgcolor: 'rgba(245,158,11,0.08)', borderColor: 'warning.light' } }}>
            不儲存，直接繼續
          </Button>
          <Button fullWidth variant="outlined" onClick={onCancel}
            sx={{ borderColor: 'divider', color: 'text.secondary', '&:hover': { borderColor: 'primary.main' } }}>
            取消
          </Button>
        </Box>
      </Box>
    </Dialog>
  )
}
