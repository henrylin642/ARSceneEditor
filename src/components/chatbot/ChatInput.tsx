import { useState, KeyboardEvent } from 'react'
import Box from '@mui/material/Box'
import TextField from '@mui/material/TextField'
import IconButton from '@mui/material/IconButton'
import Tooltip from '@mui/material/Tooltip'

interface Props {
  onSend: (message: string) => void
  disabled?: boolean
}

export default function ChatInput({ onSend, disabled }: Props) {
  const [value, setValue] = useState('')

  const handleSend = () => {
    const trimmed = value.trim()
    if (!trimmed || disabled) return
    onSend(trimmed)
    setValue('')
  }

  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  return (
    <Box sx={{
      display: 'flex', alignItems: 'flex-end', gap: 1, p: 1.5,
      borderTop: '1px solid', borderColor: 'divider', bgcolor: 'background.default',
    }}>
      <TextField
        fullWidth
        multiline
        maxRows={4}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder="輸入指令，例如：新增一個紅色的大球..."
        disabled={disabled}
        size="small"
        sx={{ flex: 1 }}
        slotProps={{
          input: {
            sx: {
              fontSize: '0.78rem',
              bgcolor: 'background.paper',
              alignItems: 'flex-end',
            },
          },
        }}
      />
      <Tooltip title={disabled ? '等待 AI 回覆…' : '傳送 (Enter)'}>
        <span>
          <IconButton
            onClick={handleSend}
            disabled={disabled || !value.trim()}
            sx={{
              bgcolor: 'secondary.main',
              color: 'secondary.contrastText',
              width: 38, height: 38,
              borderRadius: 1.5,
              '&:hover': { bgcolor: 'secondary.dark' },
              '&.Mui-disabled': { bgcolor: 'action.disabledBackground', color: 'action.disabled' },
            }}
          >
            {disabled ? '⌛' : '➤'}
          </IconButton>
        </span>
      </Tooltip>
    </Box>
  )
}
