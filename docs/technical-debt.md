# 技術債記錄

本文件記錄 EasyUse AR Editor 中已知但暫時擱置的技術問題，待後續版本處理。

---

## [TD-001] GLB 匯出功能（匯出 AR 場景）

- **狀態**：⛔ 已停用
- **記錄日期**：2026-03-03
- **影響模組**：
  - `src/components/dialogs/ExportDialog.tsx`
  - `src/components/dialogs/DialogManager.tsx`（`export` dialog 邏輯）
  - `src/services/glbExporter.ts`
  - `src/components/menubar/MenuBar.tsx`（選單項目已設為 `disabled`）

### 問題描述

GLB 匯出功能存在多項已知問題，導致匯出結果不可靠：

1. **動畫相容性**：場景物件套用動畫後，匯出的 GLB 模型可能無法在 AR 應用程式中正常顯示或播放。
2. **粒子效果遺失**：粒子效果系統（`ParticleEffect.tsx`）無法序列化至 GLB 格式，匯出時完全省略。
3. **材質/貼圖問題**：部分材質設定在 `three.js` → GLB 轉換過程中可能失真或遺失。
4. **整體品質不達標**：以上問題的複合影響導致匯出功能對最終用戶而言不可靠，暫關閉以避免誤用。

### 暫행措施

- 選單項目「匯出 AR 場景」已設為 `disabled: true`，顯示標籤更改為「匯出 AR 場景（暫不支援）」。
- 底層程式碼（`ExportDialog`、`glbExporter.ts`）保留，待問題解決後可快速恢復。

### 待解決方向

- [ ] 評估以 `three.js` `GLTFExporter` 的 `animations` 選項處理動畫匯出
- [ ] 研究粒子效果的替代表示方式（如烘焙成 spritesheet 或改用 Lottie）
- [ ] 在測試場景中進行材質保真度驗證
- [ ] 考慮改為提供「場景截圖」或「預覽圖片」的輕量匯出作為過渡方案

### 相關資源

- `src/services/glbExporter.ts` — 現有匯出服務實作
- `public/assets/animation/templates/` — 動畫模板定義
- `docs/ai-architecture-discussion.md` — 場景架構設計討論

---

> 如需重新啟用匯出功能，在 `src/components/menubar/MenuBar.tsx` 中將對應選單項目的 `disabled` 改回 `false`、`onClick` 改回 `() => openDialog('export')` 即可。
