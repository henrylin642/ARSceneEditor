import { create } from 'zustand'
import type { ChatMessage, LightSuggestion, MaterialSuggestion, AssetSuggestion } from '../types/agent'
import { nanoid } from '../utils/nanoid'

const markDirtyAsync = () =>
  import('./editorStore').then((m) => m.useEditorStore.getState().markDirty())

interface ChatStore {
  messages: ChatMessage[]
  isLoading: boolean

  addMessage: (role: ChatMessage['role'], content: string) => string
  updateMessage: (id: string, content: string, isStreaming?: boolean, suggestions?: LightSuggestion[], materialSuggestions?: MaterialSuggestion[], assetSuggestions?: AssetSuggestion[]) => void
  setLoading: (loading: boolean) => void
  clearMessages: () => void
}

export const useChatStore = create<ChatStore>((set) => ({
  messages: [
    {
      id: nanoid(),
      role: 'assistant',
      content:
        '你好！我是 EasyUse AR 場景助理 🎨\n\n你可以用自然語言告訴我你想要的場景，例如：\n• 「新增一個椅子」\n• 「把椅子移到左邊」\n• 「幫我清空場景，然後建立一個圓柱加上紅色圓球」',
      timestamp: new Date(),
    },
  ],
  isLoading: false,

  addMessage: (role, content) => {
    const id = nanoid()
    set((state) => ({
      messages: [
        ...state.messages,
        { id, role, content, timestamp: new Date() },
      ],
    }))
    markDirtyAsync()
    return id
  },

  updateMessage: (id, content, isStreaming = false, suggestions?: LightSuggestion[], materialSuggestions?: MaterialSuggestion[], assetSuggestions?: AssetSuggestion[]) =>
    set((state) => ({
      messages: state.messages.map((m) =>
        m.id === id
          ? {
              ...m,
              content,
              isStreaming,
              ...(suggestions !== undefined && { suggestions }),
              ...(materialSuggestions !== undefined && { materialSuggestions }),
              ...(assetSuggestions !== undefined && { assetSuggestions }),
            }
          : m
      ),
    })),

  setLoading: (loading) => set({ isLoading: loading }),

  clearMessages: () => set({ messages: [] }),
}))
