import { createTheme, alpha } from '@mui/material/styles'

// ─── 色彩色階（同 MUI Marketing Page 範本）─────────────────────────────────
export const brand = {
  50:  'hsl(210, 100%, 95%)',
  100: 'hsl(210, 100%, 92%)',
  200: 'hsl(210, 100%, 80%)',
  300: 'hsl(210, 100%, 65%)',
  400: 'hsl(210, 98%, 48%)',
  500: 'hsl(210, 98%, 42%)',
  600: 'hsl(210, 98%, 55%)',
  700: 'hsl(210, 100%, 35%)',
  800: 'hsl(210, 100%, 16%)',
  900: 'hsl(210, 100%, 21%)',
}

export const gray = {
  50:  'hsl(220, 35%, 97%)',
  100: 'hsl(220, 30%, 94%)',
  200: 'hsl(220, 20%, 88%)',
  300: 'hsl(220, 20%, 80%)',
  400: 'hsl(220, 20%, 65%)',
  500: 'hsl(220, 20%, 42%)',
  600: 'hsl(220, 20%, 35%)',
  700: 'hsl(220, 20%, 25%)',
  800: 'hsl(220, 30%, 6%)',
  900: 'hsl(220, 35%, 3%)',
}

export const green = {
  50:  'hsl(120, 80%, 98%)',
  100: 'hsl(120, 75%, 94%)',
  200: 'hsl(120, 75%, 87%)',
  300: 'hsl(120, 61%, 77%)',
  400: 'hsl(120, 44%, 53%)',
  500: 'hsl(120, 59%, 30%)',
  600: 'hsl(120, 70%, 25%)',
  700: 'hsl(120, 75%, 16%)',
  800: 'hsl(120, 84%, 10%)',
  900: 'hsl(120, 87%, 6%)',
}

export const orange = {
  50:  'hsl(45, 100%, 97%)',
  100: 'hsl(45, 92%, 90%)',
  200: 'hsl(45, 94%, 80%)',
  300: 'hsl(45, 90%, 65%)',
  400: 'hsl(45, 90%, 40%)',
  500: 'hsl(45, 90%, 35%)',
  600: 'hsl(45, 91%, 25%)',
  700: 'hsl(45, 94%, 20%)',
  800: 'hsl(45, 95%, 16%)',
  900: 'hsl(45, 93%, 12%)',
}

export const red = {
  50:  'hsl(0, 100%, 97%)',
  100: 'hsl(0, 92%, 90%)',
  200: 'hsl(0, 94%, 80%)',
  300: 'hsl(0, 90%, 65%)',
  400: 'hsl(0, 90%, 40%)',
  500: 'hsl(0, 90%, 30%)',
  600: 'hsl(0, 91%, 25%)',
  700: 'hsl(0, 94%, 18%)',
  800: 'hsl(0, 95%, 12%)',
  900: 'hsl(0, 93%, 6%)',
}

// ─── 常用捷徑（元件覆寫使用）──────────────────────────────────────────────────
const BG_DEFAULT  = gray[900]
const BG_PAPER    = 'hsl(220, 30%, 7%)'
const BG_SURFACE  = 'hsl(220, 25%, 10%)'

const DIVIDER = alpha(gray[700], 0.6)

const PRIMARY       = brand[400]
const PRIMARY_LIGHT = brand[300]
const PRIMARY_DARK  = brand[700]

const ACCENT       = orange[400]
const ACCENT_LIGHT = orange[300]

const TEXT_PRIMARY   = 'hsl(0, 0%, 100%)'
const TEXT_SECONDARY = gray[400]
const TEXT_MUTED     = gray[600]

// ─── EasyUse AR Editor MUI Dark Theme ────────────────────────────────────────
const theme = createTheme({
  palette: {
    mode: 'dark',
    primary: {
      light:        PRIMARY_LIGHT,
      main:         PRIMARY,
      dark:         PRIMARY_DARK,
      contrastText: brand[50],
    },
    secondary: {
      light:        ACCENT_LIGHT,
      main:         ACCENT,
      dark:         orange[500],
      contrastText: gray[900],
    },
    background: {
      default: BG_DEFAULT,
      paper:   BG_PAPER,
    },
    text: {
      primary:   TEXT_PRIMARY,
      secondary: TEXT_SECONDARY,
      disabled:  gray[600],
    },
    divider: DIVIDER,
    error: {
      light: red[400],
      main:  red[500],
      dark:  red[700],
    },
    warning: {
      light: orange[400],
      main:  orange[500],
      dark:  orange[700],
    },
    success: {
      light: green[400],
      main:  green[500],
      dark:  green[700],
    },
    info: {
      light: brand[300],
      main:  brand[400],
      dark:  brand[700],
    },
    action: {
      hover:              alpha(gray[600], 0.2),
      selected:           alpha(gray[600], 0.3),
      disabledBackground: alpha(gray[600], 0.12),
      disabled:           alpha(TEXT_PRIMARY, 0.26),
    },
  },

  typography: {
    fontFamily: "'Inter', 'Segoe UI', system-ui, sans-serif",
    fontSize: 13,
    button: { textTransform: 'none', fontWeight: 600 },
    caption: { fontSize: '0.7rem' },
  },

  shape: { borderRadius: 8 },

  components: {
    // ── AppBar ──────────────────────────────────────────────────────
    MuiAppBar: {
      defaultProps: { elevation: 0 },
      styleOverrides: {
        root: {
          backgroundColor: BG_DEFAULT,
          borderBottom: `1px solid ${DIVIDER}`,
          backgroundImage: 'none',
        },
      },
    },

    // ── Toolbar ─────────────────────────────────────────────────────
    MuiToolbar: {
      styleOverrides: {
        root: {
          minHeight: '32px !important',
          paddingLeft:  '8px !important',
          paddingRight: '8px !important',
        },
      },
    },

    // ── Paper ───────────────────────────────────────────────────────
    MuiPaper: {
      defaultProps: { elevation: 0 },
      styleOverrides: {
        root: {
          backgroundImage: 'none',
          backgroundColor: BG_PAPER,
          border: `1px solid ${DIVIDER}`,
        },
      },
    },

    // ── Menu ────────────────────────────────────────────────────────
    MuiMenu: {
      styleOverrides: {
        paper: {
          backgroundColor: BG_PAPER,
          border: `1px solid ${DIVIDER}`,
          borderRadius: '10px',
          minWidth: 200,
          boxShadow: 'hsla(220, 30%, 5%, 0.7) 0px 4px 16px 0px, hsla(220, 25%, 10%, 0.8) 0px 8px 16px -5px',
        },
        list: { padding: '4px 0' },
      },
    },

    MuiMenuItem: {
      styleOverrides: {
        root: {
          fontSize: '0.78rem',
          color: TEXT_SECONDARY,
          paddingTop: 6, paddingBottom: 6,
          paddingLeft: 12, paddingRight: 12,
          gap: 8,
          '&:hover': {
            backgroundColor: alpha(PRIMARY, 0.12),
            color: TEXT_PRIMARY,
          },
          '&.Mui-disabled': { opacity: 0.4, color: gray[600] },
          '&.danger': {
            color: red[400],
            '&:hover': { backgroundColor: alpha(red[400], 0.1) },
          },
        },
      },
    },

    // ── Divider ─────────────────────────────────────────────────────
    MuiDivider: {
      styleOverrides: {
        root: { borderColor: DIVIDER, margin: '4px 0' },
      },
    },

    // ── Button ──────────────────────────────────────────────────────
    MuiButton: {
      styleOverrides: {
        root: {
          borderRadius: 6,
          fontSize: '0.75rem',
          padding: '4px 10px',
          minWidth: 0,
        },
        sizeSmall: { fontSize: '0.7rem', padding: '3px 8px' },
        containedPrimary: {
          background: `linear-gradient(135deg, ${PRIMARY}, ${PRIMARY_LIGHT})`,
          '&:hover': { background: `linear-gradient(135deg, ${PRIMARY_DARK}, ${PRIMARY})` },
        },
        containedSecondary: { color: gray[900], fontWeight: 700 },
      },
    },

    // ── ToggleButton ─────────────────────────────────────────────────
    MuiToggleButton: {
      styleOverrides: {
        root: {
          fontSize: '0.72rem',
          padding: '4px 10px',
          color: TEXT_SECONDARY,
          borderColor: DIVIDER,
          backgroundColor: BG_SURFACE,
          '&:hover': {
            backgroundColor: alpha(gray[600], 0.2),
            borderColor: alpha(ACCENT, 0.4),
            color: ACCENT_LIGHT,
          },
          '&.Mui-selected': {
            backgroundColor: alpha(PRIMARY, 0.18),
            borderColor: alpha(PRIMARY, 0.5),
            color: PRIMARY_LIGHT,
            '&:hover': { backgroundColor: alpha(PRIMARY, 0.26) },
          },
          '&.Mui-disabled': { opacity: 0.3 },
        },
      },
    },

    MuiToggleButtonGroup: {
      styleOverrides: {
        root: { gap: 2 },
        grouped: {
          margin: 0,
          border: `1px solid ${DIVIDER} !important`,
          borderRadius: '6px !important',
        },
      },
    },

    // ── IconButton ───────────────────────────────────────────────────
    MuiIconButton: {
      styleOverrides: {
        root: {
          borderRadius: 6,
          padding: 5,
          color: TEXT_MUTED,
          '&:hover': {
            backgroundColor: alpha(PRIMARY, 0.12),
            color: TEXT_SECONDARY,
          },
          '&.Mui-disabled': { opacity: 0.3 },
        },
        sizeSmall: { padding: 3, fontSize: '1rem' },
      },
    },

    // ── Tabs ─────────────────────────────────────────────────────────
    MuiTabs: {
      styleOverrides: {
        root: { minHeight: 32, borderBottom: `1px solid ${DIVIDER}` },
        indicator: { backgroundColor: ACCENT, height: 2 },
      },
    },

    MuiTab: {
      styleOverrides: {
        root: {
          minHeight: 32,
          fontSize: '0.72rem',
          fontWeight: 600,
          color: TEXT_MUTED,
          padding: '6px 12px',
          '&.Mui-selected': { color: ACCENT },
        },
      },
    },

    // ── TextField / OutlinedInput ────────────────────────────────────
    MuiTextField: {
      defaultProps: { size: 'small', variant: 'outlined' },
    },

    MuiOutlinedInput: {
      styleOverrides: {
        root: {
          fontSize: '0.78rem',
          backgroundColor: BG_DEFAULT,
          '& .MuiOutlinedInput-notchedOutline': { borderColor: DIVIDER },
          '&:hover .MuiOutlinedInput-notchedOutline': { borderColor: alpha(PRIMARY, 0.5) },
          '&.Mui-focused .MuiOutlinedInput-notchedOutline': {
            borderColor: ACCENT,
            borderWidth: 1,
          },
        },
        input: { padding: '4px 8px' },
      },
    },

    MuiInputLabel: {
      styleOverrides: {
        root: {
          fontSize: '0.75rem',
          color: TEXT_MUTED,
          '&.Mui-focused': { color: ACCENT },
        },
      },
    },

    // ── Slider ───────────────────────────────────────────────────────
    MuiSlider: {
      styleOverrides: {
        root: { color: ACCENT, height: 3, padding: '8px 0' },
        thumb: {
          width: 12, height: 12,
          '&:hover, &.Mui-focusVisible': { boxShadow: `0 0 0 6px ${alpha(ACCENT, 0.16)}` },
        },
        track: { height: 3 },
        rail:  { height: 3, opacity: 0.3 },
      },
    },

    // ── Tooltip ──────────────────────────────────────────────────────
    MuiTooltip: {
      defaultProps: { arrow: true, placement: 'bottom' },
      styleOverrides: {
        tooltip: {
          backgroundColor: BG_SURFACE,
          border: `1px solid ${DIVIDER}`,
          fontSize: '0.7rem',
          color: TEXT_SECONDARY,
          padding: '5px 10px',
        },
        arrow: { color: BG_SURFACE },
      },
    },

    // ── List ─────────────────────────────────────────────────────────
    MuiList: {
      styleOverrides: { root: { padding: 0 } },
    },

    MuiListItem: {
      styleOverrides: { root: { padding: '4px 12px' } },
    },

    MuiListItemButton: {
      styleOverrides: {
        root: {
          padding: '6px 12px',
          borderRadius: 0,
          borderLeft: '2px solid transparent',
          '&:hover': { backgroundColor: BG_SURFACE },
          '&.Mui-selected': {
            backgroundColor: alpha(PRIMARY, 0.14),
            borderLeftColor: ACCENT,
            color: ACCENT_LIGHT,
            '&:hover': { backgroundColor: alpha(PRIMARY, 0.22) },
          },
        },
      },
    },

    MuiListItemText: {
      styleOverrides: {
        primary:   { fontSize: '0.8rem' },
        secondary: { fontSize: '0.7rem' },
      },
    },

    // ── Chip ─────────────────────────────────────────────────────────
    MuiChip: {
      styleOverrides: {
        root: { height: 20, fontSize: '0.65rem', borderRadius: 4 },
        colorPrimary: {
          backgroundColor: alpha(PRIMARY, 0.2),
          color: PRIMARY_LIGHT,
          border: `1px solid ${alpha(PRIMARY, 0.3)}`,
        },
        colorSecondary: {
          backgroundColor: alpha(ACCENT, 0.2),
          color: ACCENT_LIGHT,
          border: `1px solid ${alpha(ACCENT, 0.3)}`,
        },
      },
    },

    // ── Dialog ───────────────────────────────────────────────────────
    MuiDialog: {
      styleOverrides: {
        paper: {
          backgroundColor: BG_PAPER,
          border: `1px solid ${DIVIDER}`,
          borderRadius: 12,
          boxShadow: 'hsla(220, 30%, 5%, 0.7) 0px 24px 64px 0px',
        },
      },
    },

    MuiDialogTitle: {
      styleOverrides: {
        root: {
          fontSize: '0.85rem',
          fontWeight: 600,
          color: TEXT_SECONDARY,
          padding: '14px 20px 10px',
          borderBottom: `1px solid ${DIVIDER}`,
        },
      },
    },

    MuiDialogContent: {
      styleOverrides: { root: { padding: '16px 20px' } },
    },

    MuiDialogActions: {
      styleOverrides: {
        root: {
          padding: '10px 20px 16px',
          gap: 8,
          borderTop: `1px solid ${DIVIDER}`,
        },
      },
    },

    // ── Switch ───────────────────────────────────────────────────────
    MuiSwitch: {
      styleOverrides: {
        root: { width: 36, height: 20, padding: 0 },
        switchBase: {
          padding: 2,
          '&.Mui-checked': {
            color: '#fff',
            transform: 'translateX(16px)',
            '& + .MuiSwitch-track': { backgroundColor: ACCENT, opacity: 1 },
          },
        },
        thumb: { width: 16, height: 16 },
        track: { borderRadius: 10, backgroundColor: gray[700], opacity: 1 },
      },
    },

    // ── Scrollbar (via CssBaseline) ──────────────────────────────────
    MuiCssBaseline: {
      styleOverrides: {
        'html, body, #root': { width: '100%', height: '100%', overflow: 'hidden' },
        '*::-webkit-scrollbar': { width: '5px', height: '5px' },
        '*::-webkit-scrollbar-track': { background: BG_PAPER },
        '*::-webkit-scrollbar-thumb': { background: gray[700], borderRadius: '3px' },
        '*::-webkit-scrollbar-thumb:hover': { background: ACCENT },
        'input[type="number"]::-webkit-inner-spin-button, input[type="number"]::-webkit-outer-spin-button': {
          WebkitAppearance: 'none',
          margin: 0,
        },
      },
    },
  },
})

export default theme
