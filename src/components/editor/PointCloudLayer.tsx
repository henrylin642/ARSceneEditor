import { useEffect, useMemo, useRef } from 'react'
import { useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { PLYLoader } from 'three/examples/jsm/loaders/PLYLoader.js'
import { usePointCloudStore } from '../../store/pointCloudStore'

/**
 * PointCloudLayer — 在 3D 視口中渲染點雲作為空間參照背景
 *
 * 特性：
 * - 使用 PLYLoader 載入 PLY 格式點雲
 * - 不可選取、不可編輯（純參照用途）
 * - 支援透明度、點大小、整體縮放
 * - 如果 PLY 沒有顏色資訊，使用漸層色
 */
export default function PointCloudLayer() {
    const pointCloud = usePointCloudStore((s) => s.pointCloud)
    const pointsRef = useRef<THREE.Points>(null)
    const { invalidate } = useThree()

    // PLY 載入器（memoized）
    const loader = useMemo(() => new PLYLoader(), [])

    // 載入 PLY 幾何體
    useEffect(() => {
        if (!pointCloud?.url || !pointCloud.visible) return

        let cancelled = false

        loader.load(
            pointCloud.url,
            (geometry) => {
                if (cancelled || !pointsRef.current) return

                // 置中幾何體
                geometry.computeBoundingBox()
                const center = new THREE.Vector3()
                geometry.boundingBox!.getCenter(center)
                geometry.translate(-center.x, -center.y, -center.z)

                // 如果沒有顏色屬性，根據高度生成漸層色
                if (!geometry.attributes.color) {
                    const positions = geometry.attributes.position
                    const colors = new Float32Array(positions.count * 3)
                    const bbox = geometry.boundingBox!
                    const yRange = bbox.max.y - bbox.min.y || 1

                    for (let i = 0; i < positions.count; i++) {
                        const y = positions.getY(i)
                        const t = (y - bbox.min.y) / yRange
                        // 低處偏藍綠，高處偏橘黃
                        colors[i * 3] = 0.2 + t * 0.6       // R
                        colors[i * 3 + 1] = 0.5 + t * 0.3   // G
                        colors[i * 3 + 2] = 0.8 - t * 0.5   // B
                    }
                    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3))
                }

                // 替換舊幾何體
                if (pointsRef.current.geometry) {
                    pointsRef.current.geometry.dispose()
                }
                pointsRef.current.geometry = geometry
                invalidate()
            },
            undefined,
            (error) => {
                console.error('[PointCloudLayer] PLY 載入失敗:', error)
            },
        )

        return () => {
            cancelled = true
        }
    }, [pointCloud?.url, pointCloud?.visible, loader, invalidate])

    // 不顯示或沒有點雲時不渲染
    if (!pointCloud || !pointCloud.visible) return null

    return (
        <points
            ref={pointsRef}
            scale={[pointCloud.scale, pointCloud.scale, pointCloud.scale]}
            raycast={() => { }}  // 禁止射線檢測（不可選取）
        >
            <bufferGeometry />
            <pointsMaterial
                size={pointCloud.pointSize * 0.01}
                vertexColors
                transparent
                opacity={pointCloud.opacity}
                sizeAttenuation
                depthWrite={false}
            />
        </points>
    )
}
