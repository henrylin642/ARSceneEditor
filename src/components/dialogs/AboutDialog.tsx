import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Typography from '@mui/material/Typography'
import Divider from '@mui/material/Divider'
import Dialog from '../ui/Dialog'
import { APP_VERSION } from '../../types/eua'

interface Props { open: boolean; onClose: () => void }

export default function AboutDialog({ open, onClose }: Props) {
  return (
    <Dialog open={open} title="關於 EasyUse AR Editor" onClose={onClose}>
      <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2, py: 1, textAlign: 'center' }}>
        <Typography sx={{ fontSize: '1.3rem', fontWeight: 800, background: 'linear-gradient(90deg,#f59e0b,#a78bfa)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
          EasyUse AR Editor
        </Typography>
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
          <Typography variant="body2" sx={{ color: 'text.secondary' }}>
            版本：<Box component="span" sx={{ fontFamily: 'monospace', color: 'text.primary' }}>{APP_VERSION}</Box>
          </Typography>
          <Typography variant="body2" sx={{ color: 'text.secondary' }}>輕鬆打造你的 AR 場景</Typography>
        </Box>
        <Divider sx={{ width: '100%' }} />
        <Typography variant="caption" sx={{ color: 'text.disabled' }}>
          © 2026 EasyUse Team. All rights reserved.
        </Typography>
        <Button fullWidth variant="contained" color="primary" onClick={onClose} sx={{ mt: 0.5 }}>
          關閉
        </Button>
      </Box>
    </Dialog>
  )
}
