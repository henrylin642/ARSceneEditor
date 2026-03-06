import Box from '@mui/material/Box'
import Paper from '@mui/material/Paper'
import Avatar from '@mui/material/Avatar'
import Typography from '@mui/material/Typography'
import CardActionArea from '@mui/material/CardActionArea'
import type { ChatMessage, LightSuggestion, MaterialSuggestion, AssetSuggestion } from '../../types/agent'

interface Props {
  message: ChatMessage
  onSuggestionClick?: (suggestion: LightSuggestion) => void
  onMaterialSuggestionClick?: (suggestion: MaterialSuggestion) => void
  onAssetSuggestionClick?: (suggestion: AssetSuggestion) => void
}

export default function MessageBubble({ message, onSuggestionClick, onMaterialSuggestionClick, onAssetSuggestionClick }: Props) {
  const isUser = message.role === 'user'
  const hasSuggestions = !isUser && !message.isStreaming && (message.suggestions?.length ?? 0) > 0
  const hasMaterialSuggestions = !isUser && !message.isStreaming && (message.materialSuggestions?.length ?? 0) > 0
  const hasAssetSuggestions = !isUser && !message.isStreaming && (message.assetSuggestions?.length ?? 0) > 0

  return (
    <Box sx={{ display: 'flex', justifyContent: isUser ? 'flex-end' : 'flex-start', mb: 1.5, gap: 1, alignItems: 'flex-start' }}>
      {/* AI 頭像 */}
      {!isUser && (
        <Avatar
          sx={{
            width: 26, height: 26, fontSize: '0.6rem', fontWeight: 800,
            mt: 0.25, flexShrink: 0,
            background: 'linear-gradient(135deg, #a78bfa, #7c3aed)',
          }}
        >
          AI
        </Avatar>
      )}

      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.75, maxWidth: '80%' }}>
        {/* 訊息氣泡 */}
        <Paper
          elevation={0}
          sx={{
            px: 1.5, py: 1,
            fontSize: '0.78rem',
            lineHeight: 1.6,
            whiteSpace: 'pre-wrap',
            ...(isUser ? {
              background: 'linear-gradient(135deg, rgba(245,158,11,0.18), rgba(217,119,6,0.08))',
              border: '1px solid rgba(245,158,11,0.25)',
              color: '#fde68a',
              borderTopRightRadius: '2px !important',
            } : {
              bgcolor: '#1c1a35',
              border: '1px solid',
              borderColor: 'divider',
              color: 'text.primary',
              borderTopLeftRadius: '2px !important',
            }),
          }}
        >
          {message.content}
          {message.isStreaming && (
            <Box
              component="span"
              sx={{
                display: 'inline-block', width: 6, height: 14,
                bgcolor: 'primary.light', ml: 0.5, borderRadius: 0.5,
                animation: 'blink 1s step-end infinite',
                '@keyframes blink': { '50%': { opacity: 0 } },
                verticalAlign: 'middle',
              }}
            />
          )}
        </Paper>

        {/* 燈光建議 */}
        {hasSuggestions && (
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.75 }}>
            {message.suggestions!.map((s, i) => (
              <Paper
                key={i}
                elevation={0}
                sx={{ border: '1px solid #3d3870', bgcolor: '#181630', overflow: 'hidden', cursor: 'pointer' }}
              >
                <CardActionArea onClick={() => onSuggestionClick?.(s)} sx={{ p: 1.25 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <Typography sx={{ fontSize: '0.65rem', color: 'primary.light' }}>💡</Typography>
                    <Typography sx={{ fontSize: '0.72rem', fontWeight: 600, color: 'text.primary' }}>{s.label}</Typography>
                  </Box>
                  {s.description && (
                    <Typography sx={{ fontSize: '0.65rem', color: 'text.secondary', mt: 0.25 }}>{s.description}</Typography>
                  )}
                </CardActionArea>
              </Paper>
            ))}
          </Box>
        )}

        {/* 材質建議 */}
        {hasMaterialSuggestions && (
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.75 }}>
            {message.materialSuggestions!.map((s, i) => (
              <Paper
                key={i}
                elevation={0}
                sx={{ border: '1px solid #3d5870', bgcolor: '#161e30', overflow: 'hidden', cursor: 'pointer' }}
              >
                <CardActionArea onClick={() => onMaterialSuggestionClick?.(s)} sx={{ p: 1.25 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <Typography sx={{ fontSize: '0.65rem', color: '#60a5fa' }}>🎨</Typography>
                    <Typography sx={{ fontSize: '0.72rem', fontWeight: 600, color: 'text.primary' }}>{s.label}</Typography>
                  </Box>
                  {s.description && (
                    <Typography sx={{ fontSize: '0.65rem', color: 'text.secondary', mt: 0.25 }}>{s.description}</Typography>
                  )}
                </CardActionArea>
              </Paper>
            ))}
          </Box>
        )}

        {/* 素材縮圖建議 */}
        {hasAssetSuggestions && (
          <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1 }}>
            {message.assetSuggestions!.map((s, i) => (
              <Paper
                key={i}
                elevation={0}
                sx={{ border: '1px solid #3d3870', bgcolor: '#181630', overflow: 'hidden', cursor: 'pointer' }}
              >
                <CardActionArea onClick={() => onAssetSuggestionClick?.(s)}>
                  <Box sx={{ width: '100%', aspectRatio: '1', bgcolor: 'background.default', overflow: 'hidden' }}>
                    <Box
                      component="img"
                      src={s.thumbnail}
                      alt={s.label}
                      onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = 'none' }}
                      sx={{ width: '100%', height: '100%', objectFit: 'cover', transition: 'transform 0.2s', '&:hover': { transform: 'scale(1.05)' } }}
                    />
                  </Box>
                  <Box sx={{ px: 1, py: 0.75 }}>
                    <Typography sx={{ fontSize: '0.68rem', fontWeight: 500, color: 'text.primary', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {s.label}
                    </Typography>
                  </Box>
                </CardActionArea>
              </Paper>
            ))}
          </Box>
        )}
      </Box>

      {/* 使用者頭像 */}
      {isUser && (
        <Avatar
          sx={{
            width: 26, height: 26, fontSize: '0.6rem', fontWeight: 800,
            mt: 0.25, flexShrink: 0,
            background: 'linear-gradient(135deg, #f59e0b, #d97706)',
            color: '#0d0c1a',
          }}
        >
          Me
        </Avatar>
      )}
    </Box>
  )
}
