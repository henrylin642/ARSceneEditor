import { useRef, useState } from 'react'
import Dialog from '@mui/material/Dialog'
import DialogTitle from '@mui/material/DialogTitle'
import DialogContent from '@mui/material/DialogContent'
import DialogActions from '@mui/material/DialogActions'
import Button from '@mui/material/Button'
import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import Slider from '@mui/material/Slider'
import Switch from '@mui/material/Switch'
import LinearProgress from '@mui/material/LinearProgress'
import Divider from '@mui/material/Divider'
import Alert from '@mui/material/Alert'
import { usePointCloudStore } from '../../store/pointCloudStore'
import { loadLocalPLY, uploadVideoForReconstruction } from '../../services/reconstructionService'

interface Props {
    open: boolean
    onClose: () => void
}

export default function PointCloudDialog({ open, onClose }: Props) {
    const {
        pointCloud,
        updatePointCloud,
        clearPointCloud,
        reconstructionStatus,
        reconstructionProgress,
        reconstructionError,
    } = usePointCloudStore()

    const fileInputRef = useRef<HTMLInputElement>(null)
    const videoInputRef = useRef<HTMLInputElement>(null)
    const [tab, setTab] = useState<'load' | 'scan'>('load')

    const isProcessing =
        reconstructionStatus === 'uploading' ||
        reconstructionStatus === 'processing' ||
        reconstructionStatus === 'downloading'

    // ─── 載入本地 PLY ────
    const handlePLYSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0]
        if (!file) return
        loadLocalPLY(file)
    }

    // ─── 上傳影片到伺服器 ─────
    const handleVideoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0]
        if (!file) return
        try {
            await uploadVideoForReconstruction(file)
        } catch {
            // 錯誤已由 store 處理
        }
    }

    return (
        <Dialog open={open} onClose={onClose} maxWidth="xs" fullWidth>
            <DialogTitle sx={{ pb: 1 }}>🌐 空間掃描 / 點雲</DialogTitle>

            <DialogContent>
                {/* 分頁按鈕 */}
                <Box sx={{ display: 'flex', gap: 1, mb: 2 }}>
                    <Button
                        size="small"
                        variant={tab === 'load' ? 'contained' : 'outlined'}
                        onClick={() => setTab('load')}
                        sx={{ flex: 1 }}
                    >
                        載入 PLY 檔案
                    </Button>
                    <Button
                        size="small"
                        variant={tab === 'scan' ? 'contained' : 'outlined'}
                        onClick={() => setTab('scan')}
                        sx={{ flex: 1 }}
                    >
                        影片掃描重建
                    </Button>
                </Box>

                {/* ── Tab 1: 載入本地 PLY ── */}
                {tab === 'load' && (
                    <Box>
                        <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
                            選擇一個 PLY 格式的點雲檔案直接載入到場景中。
                        </Typography>
                        <input
                            ref={fileInputRef}
                            type="file"
                            accept=".ply"
                            onChange={handlePLYSelect}
                            style={{ display: 'none' }}
                        />
                        <Button
                            variant="outlined"
                            fullWidth
                            onClick={() => fileInputRef.current?.click()}
                            sx={{ py: 1.5 }}
                        >
                            📂 選擇 PLY 檔案
                        </Button>
                    </Box>
                )}

                {/* ── Tab 2: 影片掃描 ── */}
                {tab === 'scan' && (
                    <Box>
                        <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
                            上傳拍攝的影片，由 SLAM3R 伺服器重建為稠密點雲。
                        </Typography>

                        <input
                            ref={videoInputRef}
                            type="file"
                            accept="video/*"
                            onChange={handleVideoUpload}
                            style={{ display: 'none' }}
                        />
                        <Button
                            variant="outlined"
                            fullWidth
                            onClick={() => videoInputRef.current?.click()}
                            disabled={isProcessing}
                            sx={{ py: 1.5 }}
                        >
                            🎬 選擇影片檔案
                        </Button>

                        {/* 進度顯示 */}
                        {isProcessing && (
                            <Box sx={{ mt: 2 }}>
                                <LinearProgress sx={{ mb: 1 }} />
                                <Typography variant="caption" color="text.secondary">
                                    {reconstructionProgress || '處理中…'}
                                </Typography>
                            </Box>
                        )}

                        {/* 錯誤訊息 */}
                        {reconstructionError && (
                            <Alert severity="error" sx={{ mt: 2 }}>
                                {reconstructionError}
                            </Alert>
                        )}
                    </Box>
                )}

                {/* ── 點雲控制（已載入時顯示）── */}
                {pointCloud && (
                    <>
                        <Divider sx={{ my: 2 }} />
                        <Typography variant="subtitle2" sx={{ mb: 1, fontWeight: 700 }}>
                            點雲控制
                        </Typography>

                        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1 }}>
                            {pointCloud.fileName}
                        </Typography>

                        {/* 顯示/隱藏 */}
                        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1 }}>
                            <Typography variant="body2">顯示點雲</Typography>
                            <Switch
                                checked={pointCloud.visible}
                                onChange={(_, v) => updatePointCloud({ visible: v })}
                                size="small"
                            />
                        </Box>

                        {/* 透明度 */}
                        <Box sx={{ mb: 1 }}>
                            <Typography variant="body2" sx={{ mb: 0.5 }}>
                                透明度: {Math.round(pointCloud.opacity * 100)}%
                            </Typography>
                            <Slider
                                value={pointCloud.opacity}
                                onChange={(_, v) => updatePointCloud({ opacity: v as number })}
                                min={0.1}
                                max={1}
                                step={0.05}
                                size="small"
                            />
                        </Box>

                        {/* 點大小 */}
                        <Box sx={{ mb: 1 }}>
                            <Typography variant="body2" sx={{ mb: 0.5 }}>
                                點大小: {pointCloud.pointSize.toFixed(1)}
                            </Typography>
                            <Slider
                                value={pointCloud.pointSize}
                                onChange={(_, v) => updatePointCloud({ pointSize: v as number })}
                                min={0.5}
                                max={10}
                                step={0.5}
                                size="small"
                            />
                        </Box>

                        {/* 縮放比例 */}
                        <Box sx={{ mb: 1 }}>
                            <Typography variant="body2" sx={{ mb: 0.5 }}>
                                縮放比例: {pointCloud.scale.toFixed(2)}x
                            </Typography>
                            <Slider
                                value={pointCloud.scale}
                                onChange={(_, v) => updatePointCloud({ scale: v as number })}
                                min={0.01}
                                max={10}
                                step={0.01}
                                size="small"
                            />
                        </Box>

                        {/* 移除 */}
                        <Button
                            variant="outlined"
                            color="error"
                            fullWidth
                            size="small"
                            onClick={clearPointCloud}
                            sx={{ mt: 1 }}
                        >
                            🗑 移除點雲
                        </Button>
                    </>
                )}
            </DialogContent>

            <DialogActions>
                <Button onClick={onClose} size="small">
                    關閉
                </Button>
            </DialogActions>
        </Dialog>
    )
}
