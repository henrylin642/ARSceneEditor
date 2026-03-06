/**
 * reconstructionService — 與 SLAM3R 重建伺服器通訊
 *
 * 目前提供兩種載入方式：
 *   1. 本地 PLY 檔案（直接載入，不需伺服器）
 *   2. 上傳影片到 SLAM3R 伺服器重建（需伺服器運作中）
 */

import { usePointCloudStore } from '../store/pointCloudStore'

// ─── SLAM3R 伺服器位址（可透過環境變數配置）───────────────────────────────────
const SLAM3R_BASE_URL = import.meta.env.VITE_SLAM3R_URL ?? 'http://localhost:8000'

// ─── 本地 PLY 載入 ─────────────────────────────────────────────────────────────
export function loadLocalPLY(file: File): void {
    const store = usePointCloudStore.getState()
    const url = URL.createObjectURL(file)
    store.setPointCloud({
        url,
        fileName: file.name,
        visible: true,
        opacity: 0.85,
        pointSize: 2.0,
        scale: 1.0,
    })
}

// ─── SLAM3R 伺服器重建 ────────────────────────────────────────────────────────
export async function uploadVideoForReconstruction(file: File): Promise<void> {
    const store = usePointCloudStore.getState()

    try {
        // Step 1: Upload
        store.setReconstructionStatus('uploading', '正在上傳影片…')
        const formData = new FormData()
        formData.append('video', file)

        const uploadRes = await fetch(`${SLAM3R_BASE_URL}/api/reconstruct`, {
            method: 'POST',
            body: formData,
        })

        if (!uploadRes.ok) {
            throw new Error(`上傳失敗: ${uploadRes.status} ${uploadRes.statusText}`)
        }

        const { jobId } = (await uploadRes.json()) as { jobId: string }

        // Step 2: Poll status
        store.setReconstructionStatus('processing', '正在重建點雲，請稍候…')
        await pollUntilDone(jobId)

        // Step 3: Download PLY
        store.setReconstructionStatus('downloading', '正在下載點雲資料…')
        const plyRes = await fetch(`${SLAM3R_BASE_URL}/api/result/${jobId}`)
        if (!plyRes.ok) {
            throw new Error(`下載點雲失敗: ${plyRes.status}`)
        }
        const blob = await plyRes.blob()
        const url = URL.createObjectURL(blob)

        store.setPointCloud({
            url,
            fileName: `scan_${jobId}.ply`,
            visible: true,
            opacity: 0.85,
            pointSize: 2.0,
            scale: 1.0,
        })
    } catch (err) {
        const message = err instanceof Error ? err.message : String(err)
        store.setReconstructionError(message)
        throw err
    }
}

// ─── 內部：Polling 重建狀態 ───────────────────────────────────────────────────
async function pollUntilDone(jobId: string, intervalMs = 3000, maxWaitMs = 600_000): Promise<void> {
    const start = Date.now()

    while (Date.now() - start < maxWaitMs) {
        const res = await fetch(`${SLAM3R_BASE_URL}/api/status/${jobId}`)
        if (!res.ok) throw new Error(`查詢狀態失敗: ${res.status}`)

        const data = (await res.json()) as { status: string; progress?: string }

        if (data.status === 'done') return
        if (data.status === 'error') throw new Error('伺服器重建失敗')

        usePointCloudStore.getState().setReconstructionStatus(
            'processing',
            data.progress ?? '正在重建中…'
        )

        await new Promise((r) => setTimeout(r, intervalMs))
    }

    throw new Error('重建超時（超過 10 分鐘）')
}
