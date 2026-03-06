# MenuBar 設計討論記錄

> 討論日期：2026-02-28

---

## 一、MenuBar 定位

- **使用對象**：習慣傳統編輯器的用戶
- **視覺風格**：Figma 風格（網頁自訂風格）
- **與 AI 對話並存**：MenuBar 是輔助入口，非主要操作流程

---

## 二、完整 MenuBar 結構

```
📁 檔案          ✏️ 編輯          🧊 物件          👁️ 檢視          ❓ 說明
│                │                │                │                │
├─ 新增場景       ├─ 復原  Ctrl+Z  ├─ 新增方塊       ├─ 重置視角       ├─ 快捷鍵說明
├─ 開啟場景       ├─ 重做  Ctrl+Y  ├─ 新增球體       ├─ ───────       ├─ 使用教學
├─ 最近開啟 ▶    ├─ ───────       ├─ 新增圓柱       ├─ 顯示格線       ├─ ───────
├─ ───────       ├─ 刪除物件 Del  ├─ 新增平面       ├─ ───────       └─ 關於
├─ 儲存  Ctrl+S  └─ 清空場景      ├─ ───────       ├─ Hierarchy
├─ 另存新檔                       ├─ 從素材庫載入    ├─ Properties
├─ ───────                        └─ ───────       └─ AI 對話面板
└─ 匯出 AR 場景                      群組物件（未來）
```

### 📁 檔案 (File)

| 項目 | 快捷鍵 | 說明 |
|------|--------|------|
| 新增場景 | Ctrl+N | 清空場景，重置 AI 對話紀錄 |
| 開啟場景 | Ctrl+O | 載入 `.eua` 檔案 |
| 最近開啟 | ▶ 子選單 | 最多顯示 10 筆，可清除紀錄 |
| 儲存 | Ctrl+S | 儲存為 `.eua` 檔案 |
| 另存新檔 | Ctrl+Shift+S | 另存為新的 `.eua` 檔案 |
| 匯出 AR 場景 | | 匯出為 `.glb` 格式 |

### ✏️ 編輯 (Edit)

| 項目 | 快捷鍵 | 說明 |
|------|--------|------|
| 復原 | Ctrl+Z | Undo |
| 重做 | Ctrl+Y | Redo |
| 刪除選取物件 | Delete | `REMOVE_OBJECT` |
| 清空場景 | | `CLEAR_SCENE`，詢問是否保留 AI 對話 |

### 🧊 物件 (Object)

| 項目 | 說明 |
|------|------|
| 新增方塊 | `ADD_OBJECT` box |
| 新增球體 | `ADD_OBJECT` sphere |
| 新增圓柱 | `ADD_OBJECT` cylinder |
| 新增平面 | `ADD_OBJECT` plane |
| 從素材庫載入… | 開啟 Asset Browser（`LOAD_ASSET`）|
| 群組物件 | `GROUP_OBJECTS`（未來擴充）|

### 👁️ 檢視 (View)

| 項目 | 說明 |
|------|------|
| 重置視角 | 回到預設相機位置 |
| 顯示/隱藏 Grid | 格線開關 |
| 顯示/隱藏 Hierarchy | 物件清單面板 |
| 顯示/隱藏 Properties | 屬性面板 |
| 顯示/隱藏 AI 對話面板 | AI 輸入介面開關 |

### ❓ 說明 (Help)

| 項目 | 說明 |
|------|------|
| 快捷鍵說明 | 開啟外部瀏覽器新頁面 |
| 使用教學 | 開啟外部瀏覽器新頁面 |
| 關於 EasyUse AR Editor | Modal 顯示版本資訊 |

---

## 三、`.eua` 存檔格式規格

### 基本資訊

| 項目 | 規格 |
|------|------|
| 格式 | JSON-based，副檔名 `.eua` |
| 版本規則 | Semantic Versioning（MAJOR.MINOR.PATCH）|
| Asset 儲存方式 | GLB 轉 Base64 嵌入 |
| 對話紀錄範圍 | 只存與目前場景相關的對話 |

### Schema 定義

```typescript
interface EUAFile {
  meta: EUAMeta
  scene: EUAScene
  assets: EUAAsset[]
  conversation: EUAMessage[]
}

interface EUAMeta {
  version: string           // e.g. "1.0.0" Semantic Versioning
  appName: "EasyUse AR Editor"
  createdAt: string         // ISO 8601
  updatedAt: string         // ISO 8601
  sceneName: string         // 用戶輸入的場景名稱
}

interface EUAScene {
  objects: SceneObject[]    // 對應 src/types/scene.ts
  light: SceneLight         // 對應 src/types/scene.ts
}

interface EUAAsset {
  assetId: string
  name: string
  category: string
  tags: string[]
  mimeType: "model/gltf-binary"
  data: string              // GLB Base64 編碼
  thumbnail?: string        // JPG/PNG Base64 編碼
  originalSize: number      // 原始 GLB 檔案大小（bytes）
}

interface EUAMessage {
  role: "user" | "model"
  content: string
  timestamp: string         // ISO 8601
}
```

### 大小限制規則

| 限制項目 | 上限 | 說明 |
|---------|------|------|
| 場景物件數量 | 100 個 | `scene.objects.length <= 100` |
| 總 Asset 大小 | 500 MB | 所有 asset 的 `originalSize` 總和 |
| 單一 Asset | 無上限 | 總大小不超過即可 |
| 對話紀錄 | 無上限 | 文字大小可忽略 |

### 驗證時機

| 時機 | 行為 |
|------|------|
| 新增 Asset 時 | 即時計算總大小，超過提示警告 |
| 儲存時 | 再次驗證，超過禁止儲存並提示 |
| 開啟檔案時 | 驗證物件數量（migration 後）|

---

## 四、Migration 機制

### 版本號規則

```
MAJOR.MINOR.PATCH
  │     │     └── Bug fix，格式不變
  │     └──────── 新增欄位，向下相容
  └────────────── 結構性變動，需要 migration
```

### 版本判斷邏輯

| 情況 | 行為 |
|------|------|
| 相同版本 | 直接載入 |
| PATCH 差異 | 直接載入（格式相同）|
| MINOR 差異 | 自動 migration（補充預設值）|
| MAJOR 差異 | 顯示警告 + 嘗試 migration |
| 版本比 APP 新 | 顯示錯誤（請更新 APP）|

### Migrator 架構

```typescript
const migrators: Record<string, Migrator> = {
  "1.x.x → 2.0.0": migrateV1toV2,
  "2.x.x → 3.0.0": migrateV2toV3,
}

interface Migrator {
  from: string        // MAJOR 版本號，e.g. "1"
  to: string          // e.g. "2"
  migrate: (oldData: unknown) => EUAFile
}
```

---

## 五、操作流程

### 💾 新增場景

```
用戶點擊「新增場景」
  ↓
若有未儲存變更 → 詢問「是否儲存目前場景？」
  [儲存] [不儲存] [取消]
  ↓
Dialog：輸入新場景名稱
  ↓
清空 sceneStore
  ↓
詢問「是否同時清除 AI 對話紀錄？」
  [清除對話] [保留對話]
```

### 💾 儲存流程

```
Ctrl+S
  ↓
首次儲存 → Dialog：輸入場景名稱
  ↓
驗證大小限制（物件數 <= 100，總大小 <= 500MB）
  ↓
收集 sceneStore 狀態 + assets（Base64 編碼）+ conversation
  ↓
組成 EUAFile JSON → 觸發瀏覽器下載 .eua
  ↓
清除「未儲存變更」標記
```

### 📂 開啟流程

```
用戶選取 .eua 檔案
  ↓
JSON.parse → 讀取 meta.version → 執行 Migration（如需要）
  ↓
驗證 schema（物件數量、必填欄位）
  ↓
還原 assets → Base64 解碼 → Blob URL → Three.js 載入
  ↓
還原 scene.objects + scene.light → 寫入 sceneStore
  ↓
還原 conversation → 寫入 AI 對話 store
```

### 📤 匯出 `.glb`

```
用戶點擊「匯出 AR 場景」
  ↓
Dialog：輸入匯出檔案名稱
  ↓
Three.js GLTFExporter 序列化
  包含：幾何、材質、紋理、動畫
  不含：燈光、AI 對話、編輯器狀態
  ↓
觸發瀏覽器下載 .glb
```

### 🗑️ 清空場景

```
用戶點擊「清空場景」
  ↓
Dialog：「是否同時清除 AI 對話紀錄？」
  [清除對話] [保留對話] [取消]
  ↓
執行 CLEAR_SCENE → 清空 sceneStore
```

---

## 六、未儲存變更偵測

### 視覺提示

```
已儲存  →  我的客廳場景
有變更  →  我的客廳場景 ●
未命名  →  未命名場景 ●
```

### 觸發偵測的操作

| 操作 | 標記為有變更 |
|------|------------|
| `ADD_OBJECT` | ✅ |
| `MODIFY_OBJECT` | ✅ |
| `REMOVE_OBJECT` | ✅ |
| `CLEAR_SCENE` | ✅ |
| `SET_LIGHT` | ✅ |
| `LOAD_ASSET` | ✅ |
| AI 對話新增訊息 | ✅ |
| 儲存完成後 | ❌ 清除標記 |

---

## 七、最近開啟的檔案

| 項目 | 規格 |
|------|------|
| 儲存位置 | `localStorage`，Key：`eua_recent_files` |
| 最多保留 | 10 筆 |
| 重新載入機制 | File System Access API（`FileSystemFileHandle`）|
| 瀏覽器相容性 | Chrome / Edge 支援，Firefox 不支援 |

---

## 八、自動儲存 (Auto Save)

| 項目 | 規格 |
|------|------|
| 觸發條件 | 有未儲存變更 + 已命名場景 |
| 觸發間隔 | 每 3 分鐘 |
| 儲存位置 | `localStorage` |
| 檔案命名 | `eua_autosave_${sceneName}` |
| 保留數量 | 最新 1 份 |
| 未命名場景 | 不觸發 |

### 狀態提示（右下角）

```
儲存中  →  ⟳ 自動儲存中
已儲存  →  ✓ 自動儲存於 14:32
失敗    →  ⚠ 自動儲存失敗
```

### 崩潰復原

```
APP 啟動時
  ↓
檢查 localStorage 是否有 eua_autosave_*
  ↓
若有 → 顯示復原提示 Banner
  ┌──────────────────────────────────────────┐
  │ ⚠ 發現未儲存的場景「我的客廳場景」        │
  │ 自動儲存時間：2026-02-28 14:32           │
  │              [忽略]  [復原場景]           │
  └──────────────────────────────────────────┘
```

---

## 九、完整 Dialog 清單

| Dialog | 觸發時機 | 內容 |
|--------|---------|------|
| 新增場景 | 點擊「新增場景」| 場景名稱輸入 |
| 儲存確認 | 首次 Ctrl+S | 場景名稱輸入 |
| 另存新檔 | Ctrl+Shift+S | 場景名稱輸入 |
| 匯出確認 | 點擊「匯出 AR 場景」| 檔案名稱輸入 |
| 未儲存警告 | 新增/開啟前有未儲存變更 | 儲存／不儲存／取消 |
| 清空確認 | 點擊「清空場景」| 是否保留 AI 對話 |
| 崩潰復原 | APP 啟動時偵測到 Auto Save | 忽略／復原 |
| 大小超限警告 | 新增 Asset 超過 500MB | 提示目前大小 |
| 版本不相容警告 | 開啟舊版 `.eua` | 嘗試 Migration |
| 關於 | Help → 關於 | 版本資訊 |

---

## 十、待討論項目

- [ ] 各 Dialog 的 UI 細節設計（欄位、按鈕、驗證規則）
- [ ] MenuBar 的 disable 狀態規則
- [ ] Hierarchy 面板設計
- [ ] Properties 面板設計
- [ ] AI 對話面板設計

---

## 相關檔案

| 檔案 | 說明 |
|------|------|
| [src/types/scene.ts](../src/types/scene.ts) | SceneObject、SceneLight 型別定義 |
| [src/types/agent.ts](../src/types/agent.ts) | ActionType、Payload 型別定義 |
| [src/agent/prompts.ts](../src/agent/prompts.ts) | Gemini System Prompt 建構 |
| [src/agent/sceneAgent.ts](../src/agent/sceneAgent.ts) | Action 執行橋接器 |
| [src/store/sceneStore.ts](../src/store/sceneStore.ts) | Zustand 場景狀態管理 |
| [docs/ai-architecture-discussion.md](./ai-architecture-discussion.md) | AI 架構討論記錄 |