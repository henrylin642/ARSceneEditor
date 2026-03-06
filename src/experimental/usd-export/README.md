# 實驗模組：USD 匯出

> **狀態：實驗性（Experimental）**  
> 這是一個探索 [OpenUSD](https://openusd.org/release/index.html) 格式可行性的獨立模組。

## 包含檔案

| 檔案 | 說明 |
|------|------|
| `usdExporter.ts` | 場景轉換為 USDA (USD ASCII) 格式的核心邏輯 |

## 功能範圍

- 將場景的**基本幾何體**（方塊、球體、圓柱、平面）匯出為 USD 原生幾何類型
- 將**素材物件 (GLB)** 以 Transform + 路徑備註的方式記錄（路徑需手動套用）
- 匯出**燈光資訊**（Directional / Ambient）
- 輸出格式：`.usda`（USD ASCII 純文字，可用文字編輯器或 USD 工具開啟）

## 已知限制

| 限制 | 說明 |
|------|------|
| 無貼圖嵌入 | 材質僅使用 `displayColor`，不含 PBR 貼圖 |
| GLB 資產無法自動連結 | 以路徑備註呈現，需手動在 USD 工具中設定 `references` |
| 無動畫資料 | 物件動畫與粒子效果不在匯出範圍 |
| 無完整 USDZ 封裝 | 目前僅輸出單一 `.usda` 文字檔，非 `.usdz` 壓縮包 |

## 相容工具

匯出的 `.usda` 可在以下工具開啟驗證：
- [usdview](https://openusd.org/release/toolset.html#usdview)（官方工具）
- [Blender](https://www.blender.org/)（需安裝 USD 外掛）
- Apple Reality Composer Pro（支援 USDA/USDZ）
- NVIDIA Omniverse

## 乾淨移除方式

若此功能不再需要，可完整移除而不影響其他功能：

1. **刪除整個實驗資料夾：**
   ```
   src/experimental/
   ```

2. **在 `MenuBar.tsx` 移除以下內容：**
   ```tsx
   // 移除此 import
   import { exportSceneAsUSDA } from '../../experimental/usd-export/usdExporter'

   // 移除 handleUsdExport callback 函數

   // 移除 fileMenu 中以下選單項目：
   { type: 'separator' },          // USD 分隔線
   { type: 'item', icon: '📐', label: '匯出 USD 場景（實驗）', ... }
   ```
