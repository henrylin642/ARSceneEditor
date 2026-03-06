export type GeometryType = 'box' | 'sphere' | 'cylinder' | 'plane'

export type ObjectSource = 'primitive' | 'asset' | 'particle'

export type MaterialMapType =
  | 'map'             // Albedo / Color
  | 'normalMap'       // 法線貼圖
  | 'roughnessMap'    // 粗糙度貼圖
  | 'metalnessMap'    // 金屬度貼圖
  | 'aoMap'           // 環境光遮蔽貼圖
  | 'emissiveMap'     // 自發光貼圖
  | 'displacementMap' // 位移貼圖
  | 'alphaMap'        // 透明度貼圖

export interface TextureEntry {
  url: string   // blob URL（上傳）或 asset 路徑
  name: string  // 原始檔名
}

/** 單一材質的完整屬性（可部分覆蓋） */
export interface MaterialProperties {
  // PBR 基礎
  color?: string              // hex，例如 '#ff0000'
  roughness?: number          // 0–1
  metalness?: number          // 0–1

  // 自發光
  emissive?: string           // hex
  emissiveIntensity?: number  // 0 以上

  // 透明
  opacity?: number            // 0–1
  transparent?: boolean

  // 表面
  wireframe?: boolean
  side?: 0 | 1 | 2            // THREE: FrontSide=0, BackSide=1, DoubleSide=2

  // 法線貼圖強度 [x, y]
  normalScale?: [number, number]

  // AO 強度
  aoMapIntensity?: number

  // 位移貼圖
  displacementScale?: number
  displacementBias?: number

  // 紋理貼圖
  maps?: Partial<Record<MaterialMapType, TextureEntry | null>>
}

/**
 * GLB 物件的材質覆蓋表：
 *   key = materialName（GLB 內的材質名稱）
 *   特殊 key '__all__' 表示套用到所有材質
 */
export type MaterialOverrideMap = Record<string, MaterialProperties>

export interface Asset {
  id: string          // e.g. "chair_modern"
  name: string        // e.g. "現代椅子"
  category: string    // e.g. "家具"
  filePath: string    // e.g. "/assets/models/interior/chair_modern.glb"
  thumbnail?: string  // e.g. "/thumbnail/models/interior/chair_modern.jpg"
  tags: string[]      // e.g. ["椅子", "家具", "室內"]
}

/** 物件動畫的可覆蓋參數（優先級高於模板內建值） */
export interface AnimationParams {
  /** 播放速度倍率，1.0 為原速，0.5 為半速，2.0 為倍速 */
  speed?: number
  /** 是否循環播放（覆蓋模板設定） */
  loop?: boolean
}

/** 粒子效果的可覆蓋參數 */
export interface ParticleParams {
  /** 發射速率倍率，1.0 為原速 */
  rateMultiplier?: number
  /** 粒子大小倍率，1.0 為原大小 */
  sizeMultiplier?: number
  /** 重力 Y 向量覆蓋（正值往下） */
  gravityY?: number
  /**
   * 粒子漸層色（由中心向外5個色票），設定後每顆粒子以放射狀漸層紋理呈現。
   * 陣列順序：[中心色, 25%, 50%, 75%, 外緣色]
   */
  gradientColors?: [string, string, string, string, string]
  /**
   * 粒子圖片索引 (0–2 對應該效果的3張 PNG)，
   * undefined 或 -1 表示不使用圖片貼圖（使用預設或漸層貼圖）
   */
  particleImageIndex?: number
}

/** 物件套用的動畫/粒子狀態 */
export interface AnimationState {
  /** 物件動畫模板 id，例如 "rotate_loop"；null 表示無動畫 */
  objectAnimation: string | null
  /** 粒子效果模板 id，例如 "confetti"；null 表示無粒子 */
  particleEffect: string | null
  /** 動畫參數覆蓋 */
  animationParams?: AnimationParams
  /** 粒子參數覆蓋（附加粒子效果用） */
  particleParams?: ParticleParams
}

export interface SceneObject {
  id: string
  name: string
  geometry: GeometryType
  position: [number, number, number]
  rotation: [number, number, number]
  scale: [number, number, number]
  color: string
  visible: boolean
  source: ObjectSource            // 來源類型：基本幾何體 or Asset 素材 or 獨立粒子
  assetId?: string                // Asset 素材的識別 ID（source === 'asset' 時有值）
  particleTemplateId?: string     // 粒子效果模板 ID（source === 'particle' 時有值）
  /** 獨立粒子物件的參數覆蓋（source === 'particle' 時使用） */
  particleParams?: ParticleParams

  /** 動畫與粒子效果設定（source !== 'particle' 時使用） */
  animation?: AnimationState

  /** Primitive 幾何體的材質自訂屬性 */
  materialProps?: MaterialProperties

  /** GLB 素材的材質覆蓋（keyed by materialName） */
  materialOverrides?: MaterialOverrideMap
}

export interface SceneLight {
  ambientIntensity: number
  directionalIntensity: number
  directionalPosition: [number, number, number]
  /** 3D 視窗背景色（hex），預設 '#08070f' */
  backgroundColor?: string
}
