import { GoogleGenerativeAI } from '@google/generative-ai'
import type { AgentResponse } from '../types/agent'

const API_KEY = import.meta.env.VITE_GEMINI_API_KEY ?? ''
const MODEL_NAME = import.meta.env.VITE_GEMINI_MODEL ?? 'gemini-2.0-flash'

let genAI: GoogleGenerativeAI | null = null

function getClient(): GoogleGenerativeAI {
  if (!genAI) {
    if (!API_KEY) {
      throw new Error('VITE_GEMINI_API_KEY 未設定，請在 .env.local 填入 API Key')
    }
    genAI = new GoogleGenerativeAI(API_KEY)
  }
  return genAI
}

/**
 * 呼叫 Gemini API（非串流）
 * @param systemPrompt 注入場景描述的 System Prompt
 * @param userMessage  使用者訊息
 * @returns 解析後的 AgentResponse
 */
export async function askGemini(
  systemPrompt: string,
  userMessage: string
): Promise<AgentResponse> {
  const client = getClient()
  const model = client.getGenerativeModel({
    model: MODEL_NAME,
    systemInstruction: systemPrompt,
    generationConfig: {
      temperature: 0.7,
      maxOutputTokens: 2048,
    },
  })

  const result = await model.generateContent(userMessage)
  const text = result.response.text().trim()

  return parseAgentResponse(text)
}

/**
 * 呼叫 Gemini API（串流）
 * @param systemPrompt 注入場景描述的 System Prompt
 * @param userMessage  使用者訊息
 * @param onChunk      每個串流 chunk 的回呼
 * @returns 解析後的完整 AgentResponse
 */
export async function askGeminiStream(
  systemPrompt: string,
  userMessage: string,
  onChunk: (partial: string) => void
): Promise<AgentResponse> {
  const client = getClient()
  const model = client.getGenerativeModel({
    model: MODEL_NAME,
    systemInstruction: systemPrompt,
    generationConfig: {
      temperature: 0.7,
      maxOutputTokens: 2048,
    },
  })

  const result = await model.generateContentStream(userMessage)
  let fullText = ''

  for await (const chunk of result.stream) {
    const chunkText = chunk.text()
    fullText += chunkText
    onChunk(fullText)
  }

  return parseAgentResponse(fullText)
}

/**
 * 解析 Gemini 回傳文字，提取 JSON 指令
 */
function parseAgentResponse(text: string): AgentResponse {
  // 移除可能的 markdown 代碼塊包裝
  const cleaned = text
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim()

  try {
    const parsed = JSON.parse(cleaned) as AgentResponse
    if (!Array.isArray(parsed.actions)) {
      parsed.actions = []
    }
    return parsed
  } catch {
    // JSON 解析失敗時，視為純文字回覆，無場景操作
    return {
      actions: [],
      message: text,
    }
  }
}
