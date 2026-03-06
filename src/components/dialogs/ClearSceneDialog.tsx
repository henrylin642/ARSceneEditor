import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Typography from '@mui/material/Typography'
import Dialog from '../ui/Dialog'

interface Props {
  open: boolean
  onConfirmClearChat: () => void
  onConfirmKeepChat: () => void
  onCancel: () => void
}

export default function ClearSceneDialog({ open, onConfirmClearChat, onConfirmKeepChat, onCancel }: Props) {
  return (
    <Dialog open={open} title="清空場景" onClose={onCancel}>
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 0.5 }}>
        <Typography variant="body2" sx={{ color: 'text.secondary', lineHeight: 1.7 }}>
          確定要清空所有場景物件？此動作無法復原。
        </Typography>
        <Typography variant="body2" sx={{ color: 'text.secondary' }}>同時清除 AI 對話紀錄？</Typography>
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
          <Button fullWidth variant="outlined" color="error" onClick={onConfirmClearChat}
            sx={{ '&:hover': { bgcolor: 'rgba(248,113,113,0.08)' } }}>
            🗑 清空場景 + 清除對話
          </Button>
          <Button fullWidth variant="outlined" onClick={onConfirmKeepChat}
            sx={{ borderColor: 'divider', color: 'text.secondary', '&:hover': { borderColor: 'primary.main' } }}>
            🗑 清空場景，保留對話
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
