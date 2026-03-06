# AI 自然語言場景操作架構討論記錄

> 討論日期：2026-02-27

---

## 一、核心問題

當用戶需求複雜度提升時，如何讓 AI 精準地將自然語言轉換為可執行的 3D 場景操作。

---

## 二、技術路線選擇

### ❌ 排除方案

| 方案 | 排除原因 |
|------|----------|
| 自訓練 LoRA | LoRA 改變語言理解行為，無法解決「執行操作」的問題，且需要大量訓練資料與 GPU |
| 自建專有 SDK（如 `ezuse.operation.select()`）| SDK 是底層執行工具，AI 要呼叫它仍需中間層，本身無法解決自然語言理解問題 |

### ✅ 採用方案：Gemini Function Calling + 場景操作橋接器

```
用戶自然語言輸入
    ↓
AICommandProcessor（對話歷史管理 + 系統提示詞）
    ↓  Function Calling
Gemini API（理解意圖 → 選擇 Function → 產出結構化參數）
    ↓  JSON 結構化輸出
SceneBridge 中間層（Function 路由 + 物件狀態追蹤 + 語意解析）
    ↓
Three.js 場景（實際渲染執行）
```

**關鍵優勢：**
- Function Calling 確保 AI 輸出符合預定格式
- 新增功能只需增加 Function Declaration
- 對話歷史讓「把那個紅色的移到左邊」類指令可以運作
- 一句話可觸發多個連續操作
- Bridge 層做驗證，不直接執行 AI 原始輸出

---

## 三、操作清單設計

### 用戶指令複雜度分層

| Level | 範例 | 特徵 |
|-------|------|------|
| 1 | 「建立一個紅色方塊」 | 單一物件、單一操作 |
| 2 | 「把方塊變大一點，然後移到左邊」 | 單一物件、複數操作 |
| 3 | 「幫我做一個客廳，沙發面對電視」 | 多物件、有語意關係 |
| 4 | 「把所有藍色的東西往後移」 | 條件篩選 + 批次操作 |
| 5 | 「場景看起來太空曠，幫我填充一下」 | 模糊需求、AI 判斷 |

---

### 現有操作清單（已實作）

| Action | 說明 |
|--------|------|
| `ADD_OBJECT` | 建立基本幾何體 (box/sphere/cylinder/plane) |
| `MODIFY_OBJECT` | 修改位置、旋轉、縮放、顏色、可見性 |
| `REMOVE_OBJECT` | 刪除物件 |
| `SELECT_OBJECT` | 選取物件 |
| `CLEAR_SCENE` | 清空場景 |
| `SET_LIGHT` | 調整環境光與平行光 |

---

### 待擴展操作清單

#### 新增：LOAD_ASSET（核心）
從素材庫載入 GLB/GLTF 模型到場景。

```typescript
interface LoadAssetPayload {
  assetId: string               // 素材 ID，AI 從 Asset 清單中選
  name?: string
  position?: [number, number, number]
  rotation?: [number, number, number]
  scale?: [number, number, number]
}
```

#### 未來規劃
| Action | 說明 |
|--------|------|
| `ANIMATE_OBJECT` | 物件動畫 |
| `GROUP_OBJECTS` | 群組多物件 |
| `BATCH_MODIFY` | 批次修改（如篩選條件） |
| `SNAP_TO_GRID` | 對齊格線 |

---

## 四、Asset 素材庫設計

### SceneObject 型別擴展

```typescript
type ObjectSource = 'primitive' | 'asset'

interface SceneObject {
  // ... 現有欄位 ...
  source: ObjectSource        // 來源類型
  assetId?: string            // Asset 素材的識別 ID
}
```

### Asset 資料結構

```typescript
interface Asset {
  id: string          // e.g. "chair_modern"
  name: string        // e.g. "現代椅子"
  category: string    // e.g. "家具"
  filePath: string    // e.g. "/assets/models/interior/chair_modern_8a84c75258.glb"
  thumbnail?: string  // e.g. "/thumbnail/models/interior/chair_modern_8a84c75258.jpg"
  tags: string[]      // e.g. ["椅子", "家具", "室內"]
}
```

> **`tags` 欄位是關鍵**：用戶說「放一張椅子」，AI 透過比對 `tags` 找到對應的 Asset ID。

### Prompt 擴展方向

目前 `prompts.ts` 只傳場景狀態給 AI，未來需同時傳入 Asset 清單：

```typescript
// 現在
buildSystemPrompt(objects, light)

// 未來
buildSystemPrompt(objects, light, availableAssets)
```

---

## 五、相對語言轉換規則

> **決策：由 AI 自行判斷**，在 System Prompt 中補充規則讓 AI 有依據。

AI 已透過 `prompts.ts` 取得完整場景狀態（每個物件的精確位置），因此可以做相對判斷。

**建議寫入 Prompt 的規則：**

```
## 相對語言轉換規則
- 「往左/右」= x 軸 ±1~2 單位
- 「往前/後」= z 軸 ±1~2 單位
- 「往上/下」= y 軸 ±1~2 單位
- 「大一點/小一點」= scale 乘以 1.5 或 0.67
- 「大很多/小很多」= scale 乘以 2 或 0.5
- 「靠近/遠離」= 朝目標方向移動 1~2 單位
- 若場景有 selectedId，優先以被選中的物件為操作對象
```

---

## 六、實作路線圖

```
階段 1（現在）              階段 2（Asset 整合）        階段 3（擴展）
──────────────────         ───────────────────         ──────────────
Prompt + JSON Schema       LOAD_ASSET Action           ANIMATE_OBJECT
相對語言規則補充             Asset 清單傳入 Prompt        GROUP_OBJECTS
快速驗證概念                tags 語意比對                BATCH_MODIFY
```

### 下一步待確認
1. Asset 素材庫的實際檔案格式與存放路徑
2. Asset 清單如何載入（靜態 JSON / 動態 API）
3. 是否需要縮圖預覽 UI

---

## 相關檔案

| 檔案 | 說明 |
|------|------|
| [src/types/scene.ts](../src/types/scene.ts) | SceneObject、SceneLight 型別定義 |
| [src/types/agent.ts](../src/types/agent.ts) | ActionType、Payload 型別定義 |
| [src/agent/prompts.ts](../src/agent/prompts.ts) | Gemini System Prompt 建構 |
| [src/agent/sceneAgent.ts](../src/agent/sceneAgent.ts) | Action 執行橋接器 |
| [src/store/sceneStore.ts](../src/store/sceneStore.ts) | Zustand 場景狀態管理 |
