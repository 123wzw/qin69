import { create } from 'zustand'
import type { ScanFrame, AScanData, ScanParams } from '../../shared/types'

interface MediumLayer {
  name: string
  velocity: number
  density: number
  thickness: number
}

interface SimulationParams {
  probe: {
    elementCount: number
    pitch: number
    frequency: number
  }
  focus: {
    focalDepth: number
    deflectionAngle: number
  }
  media: MediumLayer[]
  grid: {
    xRange: [number, number]
    zRange: [number, number]
    resolution: number
  }
}

interface SimulationResult {
  pressure: number[][]
  gridX: number[]
  gridZ: number[]
  maxPressure: number
  focalPoint: { x: number; z: number }
  beamWidth6dB: number
  interfaces: number[]
}

interface ValidationState {
  valid: boolean
  fieldErrors: Record<string, string>
}

interface SimulationStore {
  params: SimulationParams
  result: SimulationResult | null
  isComputing: boolean
  error: string | null
  validation: ValidationState
  colormap: 'viridis' | 'hot' | 'grayscale'

  scanParams: ScanParams
  scanFrames: ScanFrame[]
  currentScanIndex: number
  isScanning: boolean
  isPlaying: boolean
  playSpeed: number

  aScanData: AScanData | null
  aScanX: number
  showAScan: boolean

  setParams: (params: Partial<SimulationParams>) => void
  setProbe: (probe: Partial<SimulationParams['probe']>) => void
  setFocus: (focus: Partial<SimulationParams['focus']>) => void
  setMedia: (media: MediumLayer[]) => void
  setGrid: (grid: Partial<SimulationParams['grid']>) => void
  setResult: (result: SimulationResult | null) => void
  setIsComputing: (v: boolean) => void
  setError: (error: string | null) => void
  setValidation: (validation: ValidationState) => void
  setColormap: (c: 'viridis' | 'hot' | 'grayscale') => void

  setScanParams: (params: Partial<ScanParams>) => void
  setScanFrames: (frames: ScanFrame[]) => void
  setCurrentScanIndex: (idx: number) => void
  setIsScanning: (v: boolean) => void
  setIsPlaying: (v: boolean) => void
  setPlaySpeed: (speed: number) => void

  setAScanData: (data: AScanData | null) => void
  setAScanX: (x: number) => void
  setShowAScan: (v: boolean) => void
}

const defaultMedia: MediumLayer[] = [
  { name: '钢', velocity: 5900, density: 7850, thickness: 30 },
  { name: '铝', velocity: 6320, density: 2700, thickness: 20 },
  { name: '空气', velocity: 343, density: 1.29, thickness: 50 },
]

export const useSimulationStore = create<SimulationStore>((set) => ({
  params: {
    probe: {
      elementCount: 32,
      pitch: 0.5,
      frequency: 5,
    },
    focus: {
      focalDepth: 40,
      deflectionAngle: 0,
    },
    media: defaultMedia,
    grid: {
      xRange: [-20, 20],
      zRange: [0, 100],
      resolution: 2,
    },
  },
  result: null,
  isComputing: false,
  error: null,
  validation: { valid: true, fieldErrors: {} },
  colormap: 'viridis',

  scanParams: {
    angleStart: -30,
    angleEnd: 30,
    angleStep: 3,
    focalDepth: 40,
  },
  scanFrames: [],
  currentScanIndex: 0,
  isScanning: false,
  isPlaying: false,
  playSpeed: 5,

  aScanData: null,
  aScanX: 0,
  showAScan: false,

  setParams: (params) =>
    set((state) => ({ params: { ...state.params, ...params } })),
  setProbe: (probe) =>
    set((state) => ({
      params: { ...state.params, probe: { ...state.params.probe, ...probe } },
    })),
  setFocus: (focus) =>
    set((state) => ({
      params: { ...state.params, focus: { ...state.params.focus, ...focus } },
    })),
  setMedia: (media) => set((state) => ({ params: { ...state.params, media } })),
  setGrid: (grid) =>
    set((state) => ({
      params: { ...state.params, grid: { ...state.params.grid, ...grid } },
    })),
  setResult: (result) => set({ result }),
  setIsComputing: (isComputing) => set({ isComputing }),
  setError: (error) => set({ error }),
  setValidation: (validation) => set({ validation }),
  setColormap: (colormap) => set({ colormap }),

  setScanParams: (params) =>
    set((state) => ({
      scanParams: { ...state.scanParams, ...params },
    })),
  setScanFrames: (frames) => set({ scanFrames: frames }),
  setCurrentScanIndex: (idx) => set({ currentScanIndex: idx }),
  setIsScanning: (isScanning) => set({ isScanning }),
  setIsPlaying: (isPlaying) => set({ isPlaying }),
  setPlaySpeed: (playSpeed) => set({ playSpeed }),

  setAScanData: (aScanData) => set({ aScanData }),
  setAScanX: (aScanX) => set({ aScanX }),
  setShowAScan: (showAScan) => set({ showAScan }),
}))
