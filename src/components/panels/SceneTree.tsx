import Box from '@mui/material/Box'
import List from '@mui/material/List'
import ListItemButton from '@mui/material/ListItemButton'
import ListItemText from '@mui/material/ListItemText'
import ListItemIcon from '@mui/material/ListItemIcon'
import Typography from '@mui/material/Typography'
import IconButton from '@mui/material/IconButton'
import Chip from '@mui/material/Chip'
import { useSceneStore } from '../../store/sceneStore'

const GEOMETRY_ICON: Record<string, string> = {
  box: '☐', sphere: '○', cylinder: '⌇', plane: '▬',
}
const SOURCE_ICON: Record<string, string> = {
  asset: '📦', particle: '✨',
}

function getObjectIcon(obj: { geometry: string; source: string }): string {
  if (obj.source === 'asset')    return SOURCE_ICON.asset
  if (obj.source === 'particle') return SOURCE_ICON.particle
  return GEOMETRY_ICON[obj.geometry] ?? '•'
}
export default function SceneTree() {
  const { objects, selectedId, selectObject, removeObject } = useSceneStore()

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      {/* 標頭 */}
      <Box sx={{
        px: 1.5, py: 0.75, display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        borderBottom: '1px solid', borderColor: 'divider', bgcolor: 'background.default',
      }}>
        <Typography sx={{ fontSize: '0.65rem', fontWeight: 700, color: 'text.secondary', textTransform: 'uppercase', letterSpacing: '0.1em' }}>
          場景物件
        </Typography>
        <Chip
          label={objects.length}
          color="secondary"
          size="small"
          sx={{ height: 16, fontSize: '0.6rem', '& .MuiChip-label': { px: 0.75 } }}
        />
      </Box>

      {/* 物件列表 */}
      <Box sx={{ flex: 1, overflowY: 'auto' }}>
        {objects.length === 0 ? (
          <Box sx={{ py: 4, px: 2, textAlign: 'center' }}>
            <Typography variant="caption" sx={{ color: 'text.disabled', display: 'block', lineHeight: 1.8 }}>
              場景為空
            </Typography>
            <Typography variant="caption" sx={{ color: 'secondary.dark', fontSize: '0.65rem' }}>
              使用工具列或 AI 助理新增物件
            </Typography>
          </Box>
        ) : (
          <List dense disablePadding>
            {objects.map((obj) => (
              <ListItemButton
                key={obj.id}
                selected={selectedId === obj.id}
                onClick={() => selectObject(obj.id)}
                sx={{ px: 1.5, py: 0.75 }}
              >
                <ListItemIcon sx={{ minWidth: 24, fontSize: '1rem', opacity: 0.7, color: 'text.secondary' }}>
                  {getObjectIcon(obj)}
                </ListItemIcon>
                <ListItemText
                  primary={obj.name}
                  primaryTypographyProps={{
                    fontSize: '0.78rem',
                    color: selectedId === obj.id ? 'secondary.main' : 'text.primary',
                    noWrap: true,
                  }}
                />
                <IconButton
                  size="small"
                  onClick={(e) => { e.stopPropagation(); removeObject(obj.id) }}
                  sx={{
                    opacity: 0, color: 'error.main', p: 0.25,
                    'li:hover &': { opacity: 0.6 },
                    '&:hover': { opacity: 1, bgcolor: 'rgba(248,113,113,0.1)' },
                  }}
                  title="刪除"
                >
                  ✕
                </IconButton>
              </ListItemButton>
            ))}
          </List>
        )}
      </Box>
    </Box>
  )
}
