import MuiDialog from '@mui/material/Dialog'
import MuiDialogTitle from '@mui/material/DialogTitle'
import MuiDialogContent from '@mui/material/DialogContent'
import IconButton from '@mui/material/IconButton'
import type { ReactNode } from 'react'

interface DialogProps {
  open: boolean
  title: string
  onClose?: () => void
  children: ReactNode
  maxWidth?: 'xs' | 'sm' | 'md' | 'lg'
}

export default function Dialog({ open, title, onClose, children, maxWidth = 'xs' }: DialogProps) {
  return (
    <MuiDialog
      open={open}
      onClose={onClose}
      maxWidth={maxWidth}
      fullWidth
      aria-labelledby="dialog-title"
    >
      <MuiDialogTitle id="dialog-title" sx={{ pr: 6 }}>
        {title}
        {onClose && (
          <IconButton
            onClick={onClose}
            size="small"
            aria-label="關閉"
            sx={{ position: 'absolute', right: 10, top: 10, color: 'text.secondary' }}
          >
            ✕
          </IconButton>
        )}
      </MuiDialogTitle>
      <MuiDialogContent>
        {children}
      </MuiDialogContent>
    </MuiDialog>
  )
}
