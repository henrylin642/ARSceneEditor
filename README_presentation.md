# EasyUse AR Editor — 簡報重點

## Slide 1 — 標題
- 專案：EasyUse AR Editor (MVP)
- 版本：0.9.0（開發中）
- 重點：AI 驅動的 Web 3D 場景編輯器（React + Three.js + Gemini）

## Slide 2 — 核心價值
- 自然語言控制場景（Google Gemini 串流回應）
- 即時 3D 編輯與互動（TransformControls + Undo/Redo）
- 混合 UI：直覺面板 + AI Chatbot 建議卡片

## Slide 3 — 技術棧
- 前端：React, TypeScript, Vite
- 3D：Three.js, @react-three/fiber, @react-three/drei
- 狀態：Zustand
- AI：@google/generative-ai（Gemini）

## Slide 4 — 技術架構（詳細）
- 分層架構：Application (`App.tsx`) → View (`components/`) → State (`store/`) → Service (`services/`) → Agent (`agent/`) → Types/Utils (`types/`, `utils/`)
- View 層重點：`components/editor`（`Viewport`, `SceneObjects`, `SceneLights`）、`components/panels`（`Toolbar`, `PropertiesPanel`, `SceneTree`）、`components/chatbot`（`ChatPanel`, `ChatInput`, `MessageBubble`）
- State 層（Zustand）：`sceneStore`（物件、Transform、Undo/Redo）、`chatStore`（訊息串流、建議卡片）、`editorStore`（場景 metadata、自動儲存）、`materialStore`（執行期材質快取）
- Service 層：`geminiService`（Gemini SDK + 串流）、`euaFileService`（.eua build/parse/autosave）、`assetCatalog`/`assetIndexLoader`、`animationCatalog`、`userRequestService`
- Agent 層：`agent/prompts.ts`（buildSystemPrompt，注入場景 JSON + assets + selected materials）、`agent/sceneAgent.ts`（解析 AgentResponse → 執行 Actions）
- 資料流摘要：使用者輸入 → `ChatPanel.handleSend` → `buildSystemPrompt`（注入 scene JSON）→ `geminiService.askGeminiStream`（串流）→ `chatStore.updateMessage`（即時顯示）→ `parseAgentResponse` → `sceneAgent.executeActions` → `sceneStore` 變更 → Three.js 重繪
- 部署要點：目前 Gemini API 由前端呼叫（`VITE_`），建議上線改為後端 proxy（API key 管理、token 與計費控制）
- 關鍵檔案參考：[src/App.tsx](src/App.tsx)、[src/store/sceneStore.ts](src/store/sceneStore.ts)、[src/services/geminiService.ts](src/services/geminiService.ts)、[src/agent/sceneAgent.ts](src/agent/sceneAgent.ts)、[src/components/editor/Viewport.tsx](src/components/editor/Viewport.tsx)

## Slide 5 — 狀態管理重點
- `sceneStore`：場景物件、選取、燈光、Undo/Redo
- `chatStore`：對話歷史、串流更新、建議卡片
- `editorStore`：場景 metadata、自動儲存、面板狀態

## Slide 6 — 3D 與編輯功能
- 支援原始幾何與 GLB 資產（useGLTF）
- TransformControls（Global/Local）+ GizmoHelper
- Material 編輯（PBR、8 種貼圖）、獨立粒子系統、動畫引擎

## Slide 7 — AI 整合亮點
- System Prompt 注入場景 JSON + 選取物件材質
- 回傳結構化 JSON：`actions`、`message`、`suggestions`、`materialSuggestions`、`assetSuggestions`
- 支援建議模式（燈光/材質/素材縮圖）與直接執行 action

## Slide 8 — 支援的 Action 範例
- ADD_OBJECT / ADD_PARTICLE / LOAD_ASSET
- MODIFY_OBJECT / MODIFY_MATERIAL / SET_LIGHT
- RECORD_REQUIREMENT（用戶需求記錄，localStorage）

## Slide 9 — 開發與部署要點
- 必要工具：Node.js >=20, npm >=10
- 啟動：`npm install` → 設定 `.env.local` → `npm run dev`
- 注意：目前 Gemini API Key 在前端（VITE_ 前綴），建議改為後端 Proxy

## Slide 10 — 已知限制與後續計畫
- 問題：System Prompt token 成本、API Key 暴露、Error Boundary 缺失
- 後續：後端服務（需求收集、API Key Proxy）、WebXR AR 模式（Phase 3）、scene JSON 簡化

---

檔案來源：原 README（技術規格）摘要整理。需要我把這些頁面轉成 PPTX 或分頁格式嗎？
