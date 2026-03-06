/**
 * 通用下拉選單元件（MUI 版）
 */
import { useRef, useState } from 'react'
import Button from '@mui/material/Button'
import MuiMenu from '@mui/material/Menu'
import MuiMenuItem from '@mui/material/MenuItem'
import Divider from '@mui/material/Divider'
import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'

// ─── 型別定義 ─────────────────────────────────────────────────────────────────

export interface MenuItemEntry {
  type: 'item'
  label: string
  shortcut?: string
  icon?: string
  disabled?: boolean
  danger?: boolean
  onClick: () => void
}

export interface MenuSeparator {
  type: 'separator'
}

export interface MenuSubmenu {
  type: 'submenu'
  label: string
  icon?: string
  disabled?: boolean
  children: MenuEntry[]
}

export type MenuEntry = MenuItemEntry | MenuSeparator | MenuSubmenu

// ─── 子選單項目 ───────────────────────────────────────────────────────────────

function SubmenuItem({ entry, onClose }: { entry: MenuSubmenu; onClose: () => void }) {
  const [open, setOpen] = useState(false)

  return (
    <MuiMenuItem
      disabled={entry.disabled}
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      sx={{ position: 'relative', justifyContent: 'space-between', gap: 2 }}
    >
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
        {entry.icon && <span>{entry.icon}</span>}
        {entry.label}
      </Box>
      <Typography variant="caption" sx={{ color: 'text.disabled', ml: 1 }}>▶</Typography>

      {open && (
        <Box
          sx={{
            position: 'absolute', left: '100%', top: 0, ml: '2px',
            minWidth: 180, bgcolor: 'background.paper',
            border: '1px solid', borderColor: 'divider',
            borderRadius: 1.5, boxShadow: '0 8px 32px rgba(0,0,0,0.6)',
            py: 0.5, zIndex: 9999,
          }}
        >
          {entry.children.map((child, i) => (
            <EntryItem key={i} entry={child} onClose={onClose} />
          ))}
        </Box>
      )}
    </MuiMenuItem>
  )
}

// ─── 單一選單項目 ─────────────────────────────────────────────────────────────

function EntryItem({ entry, onClose }: { entry: MenuEntry; onClose: () => void }) {
  if (entry.type === 'separator') {
    return <Divider />
  }

  if (entry.type === 'submenu') {
    return <SubmenuItem entry={entry} onClose={onClose} />
  }

  return (
    <MuiMenuItem
      disabled={entry.disabled}
      onClick={() => { entry.onClick(); onClose() }}
      className={entry.danger ? 'danger' : ''}
      sx={{ justifyContent: 'space-between', gap: 2 }}
    >
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
        {entry.icon && <span>{entry.icon}</span>}
        {entry.label}
      </Box>
      {entry.shortcut && (
        <Typography
          variant="caption"
          sx={{ color: 'text.disabled', fontFamily: 'monospace', whiteSpace: 'nowrap', fontSize: '0.65rem' }}
        >
          {entry.shortcut}
        </Typography>
      )}
    </MuiMenuItem>
  )
}

// ─── MenuDropdown ─────────────────────────────────────────────────────────────

interface MenuDropdownProps {
  label: string
  icon?: string
  entries: MenuEntry[]
  open: boolean
  onToggle: () => void
  onClose: () => void
}

export default function MenuDropdown({ label, entries, open, onToggle, onClose }: MenuDropdownProps) {
  const anchorRef = useRef<HTMLButtonElement>(null)

  return (
    <>
      <Button
        ref={anchorRef}
        size="small"
        onClick={onToggle}
        sx={{
          fontSize: '0.72rem', py: 0.25, px: 1, minWidth: 0,
          color: open ? 'text.primary' : 'text.secondary',
          bgcolor: open ? 'rgba(45,43,94,0.7)' : 'transparent',
          borderRadius: 1,
          '&:hover': { bgcolor: 'rgba(26,25,56,0.8)', color: 'text.primary' },
        }}
      >
        {label}
      </Button>

      <MuiMenu
        anchorEl={anchorRef.current}
        open={open}
        onClose={onClose}
        disableAutoFocusItem
        anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
        transformOrigin={{ vertical: 'top', horizontal: 'left' }}
        slotProps={{ paper: { sx: { mt: '2px' } } }}
      >
        {entries.map((entry, i) => (
          <EntryItem key={i} entry={entry} onClose={onClose} />
        ))}
      </MuiMenu>
    </>
  )
}
