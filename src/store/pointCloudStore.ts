import { create } from 'zustand'

export interface PointCloudConfig {
  /** PLY 檔案的 Object URL 或遠端 URL */
  url: string
  /** 原始檔名（顯示用） */
  fileName: string
  /** 是否顯示 */
  visible: boolean
  /** 透明度 0–1 */
  opacity: number
  /** 點大小 */
  pointSize: number
  /** 整體縮放比例（用於尺度校準） */
  scale: number
}

export type ReconstructionStatus =
  | 'idle'
  | 'uploading'
  | 'processing'
  | 'downloading'
  | 'done'
  | 'error'

interface PointCloudStore {
  /** 目前載入的點雲設定 */
  pointCloud: PointCloudConfig | null

  /** 重建狀態 */
  reconstructionStatus: ReconstructionStatus
  reconstructionProgress: string
  reconstructionError: string | null

  /** Actions */
  setPointCloud: (config: PointCloudConfig) => void
  updatePointCloud: (changes: Partial<PointCloudConfig>) => void
  clearPointCloud: () => void
  setReconstructionStatus: (status: ReconstructionStatus, progress?: string) => void
  setReconstructionError: (error: string | null) => void
}

export const usePointCloudStore = create<PointCloudStore>((set) => ({
  pointCloud: null,
  reconstructionStatus: 'idle',
  reconstructionProgress: '',
  reconstructionError: null,

  setPointCloud: (config) =>
    set({
      pointCloud: config,
      reconstructionStatus: 'done',
      reconstructionProgress: '',
      reconstructionError: null,
    }),

  updatePointCloud: (changes) =>
    set((state) => ({
      pointCloud: state.pointCloud
        ? { ...state.pointCloud, ...changes }
        : null,
    })),

  clearPointCloud: () =>
    set({
      pointCloud: null,
      reconstructionStatus: 'idle',
      reconstructionProgress: '',
      reconstructionError: null,
    }),

  setReconstructionStatus: (status, progress) =>
    set({
      reconstructionStatus: status,
      reconstructionProgress: progress ?? '',
    }),

  setReconstructionError: (error) =>
    set({
      reconstructionStatus: 'error',
      reconstructionError: error,
    }),
}))
