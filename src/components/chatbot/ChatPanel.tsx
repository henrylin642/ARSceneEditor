import { useEffect, useRef } from 'react'
import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import Chip from '@mui/material/Chip'
import { useChatStore } from '../../store/chatStore'
import { useSceneStore } from '../../store/sceneStore'
import { useMaterialStore } from '../../store/materialStore'
import { askGeminiStream } from '../../services/geminiService'
import { executeActions } from '../../agent/sceneAgent'
import { buildSystemPrompt } from '../../agent/prompts'
import { getAllAssets } from '../../services/assetCatalog'
import { loadAnimationIndex } from '../../services/animationCatalog'
import type { AnimationTemplate } from '../../services/animationCatalog'
import type { LightSuggestion, MaterialSuggestion, AssetSuggestion } from '../../types/agent'
import MessageBubble from './MessageBubble'
import ChatInput from './ChatInput'

export default function ChatPanel() {
  const { messages, isLoading, addMessage, updateMessage, setLoading } = useChatStore()
  const chatContextId = useSceneStore((s) => s.chatContextId)
  const objects = useSceneStore((s) => s.objects)
  const bottomRef = useRef<HTMLDivElement>(null)
  const animTemplatesRef = useRef<AnimationTemplate[]>([])

  // 預先載入動畫模板供 AI 參考
  useEffect(() => {
    loadAnimationIndex()
      .then((idx) => { animTemplatesRef.current = idx.animations })
      .catch(console.error)
  }, [])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const handleSend = async (userText: string) => {
    if (isLoading) return
    addMessage('user', userText)
    setLoading(true)
    const assistantId = addMessage('assistant', '')
    updateMessage(assistantId, '...', true)
    try {
      const storeSnapshot = useSceneStore.getState()
      const materialSnapshot = useMaterialStore.getState()
      const lastObject = storeSnapshot.objects.at(-1) ?? null
      const effectiveContextId = storeSnapshot.chatContextId ?? lastObject?.id ?? null
      if (effectiveContextId && !storeSnapshot.chatContextId) {
        useSceneStore.getState().setChatContextId(effectiveContextId)
      }
      const contextId = effectiveContextId
      const selectedMaterials = contextId ? (materialSnapshot.extractedMaterials[contextId] ?? []) : []
      const systemPrompt = buildSystemPrompt(storeSnapshot.objects, storeSnapshot.light, getAllAssets(), contextId, selectedMaterials, animTemplatesRef.current, storeSnapshot.selectedId)
      const response = await askGeminiStream(systemPrompt, userText, (partial) => {
        try {
          const parsed = JSON.parse(partial)
          updateMessage(assistantId, parsed.message ?? '...', true)
        } catch {
          updateMessage(assistantId, '...', true)
        }
      })
      if (response.actions.length > 0) executeActions(response.actions)
      updateMessage(assistantId, response.message, false, response.suggestions, response.materialSuggestions, response.assetSuggestions)
    } catch (err: unknown) {
      const errMsg = err instanceof Error ? err.message : '發生未知錯誤'
      updateMessage(assistantId, `❌ 錯誤：${errMsg}\n\n請確認 .env.local 中的 VITE_GEMINI_API_KEY 是否正確設定。`, false)
    } finally {
      setLoading(false)
    }
  }

  const handleSuggestionClick = (suggestion: LightSuggestion) => {
    if (isLoading) return
    addMessage('user', `套用「${suggestion.label}」`)
    executeActions(suggestion.actions)
    addMessage('assistant', suggestion.message)
  }

  const handleMaterialSuggestionClick = (suggestion: MaterialSuggestion) => {
    if (isLoading) return
    addMessage('user', `套用「${suggestion.label}」`)
    executeActions(suggestion.actions)
    addMessage('assistant', suggestion.message)
  }

  const handleAssetSuggestionClick = (suggestion: AssetSuggestion) => {
    if (isLoading) return
    addMessage('user', `選擇「${suggestion.label}」`)
    executeActions(suggestion.actions)
    addMessage('assistant', suggestion.message)
  }

  const contextObject = chatContextId ? objects.find((o) => o.id === chatContextId) : null

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%', bgcolor: 'background.paper' }}>
      {/* Header */}
      <Box sx={{
        px: 1.5, py: 1, borderBottom: '1px solid', borderColor: 'divider',
        display: 'flex', alignItems: 'center', gap: 1, bgcolor: 'background.default',
      }}>
        <Box sx={{
          width: 8, height: 8, borderRadius: '50%', bgcolor: 'primary.light',
          animation: 'pulse 2s infinite',
          '@keyframes pulse': { '0%,100%': { opacity: 1 }, '50%': { opacity: 0.4 } },
        }} />
        <Typography sx={{ fontSize: '0.75rem', fontWeight: 700, color: 'text.primary' }}>AI 場景助理</Typography>
        <Chip label="Gemini" size="small" sx={{ height: 16, fontSize: '0.6rem', ml: 0.5, '& .MuiChip-label': { px: 0.75 } }} />
      </Box>

      {/* AI 目標物件提示列 */}
      <Box sx={{
        px: 1.5, py: 0.75, borderBottom: '1px solid', borderColor: 'divider',
        bgcolor: 'rgba(26,24,51,0.6)',
      }}>
        {contextObject ? (
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, minWidth: 0 }}>
            <Typography sx={{ fontSize: '0.65rem', color: 'text.disabled', flexShrink: 0 }}>AI 目標：</Typography>
            <Typography sx={{ fontSize: '0.65rem', fontWeight: 600, color: 'secondary.main', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {contextObject.name}
            </Typography>
          </Box>
        ) : (
          <Typography sx={{ fontSize: '0.65rem', color: 'text.disabled' }}>
            在 3D 視口點選物件可指定 AI 操作目標
          </Typography>
        )}
      </Box>

      {/* 訊息列表 */}
      <Box sx={{ flex: 1, overflowY: 'auto', px: 1.5, py: 1.5 }}>
        {messages.map((msg) => (
          <MessageBubble
            key={msg.id}
            message={msg}
            onSuggestionClick={handleSuggestionClick}
            onMaterialSuggestionClick={handleMaterialSuggestionClick}
            onAssetSuggestionClick={handleAssetSuggestionClick}
          />
        ))}
        <div ref={bottomRef} />
      </Box>

      {/* 輸入框 */}
      <ChatInput onSend={handleSend} disabled={isLoading} />
    </Box>
  )
}
