import { useCallback, useEffect, useRef } from 'react'
import { useSimulationStore } from '@/store/simulationStore'
import { validateAllParams, clampProbeParams, clampFocusParams } from '@/utils/validation'
import type { SimulateResponse, ScanFrame } from '../../shared/types'

export function useSimulation() {
  const {
    params,
    scanParams,
    setResult,
    setIsComputing,
    setError,
    setValidation,
    setScanFrames,
    setCurrentScanIndex,
    setIsScanning,
    setIsPlaying,
    isPlaying,
    playSpeed,
    scanFrames,
    currentScanIndex,
  } = useSimulationStore()

  const playIntervalRef = useRef<number | null>(null)

  const runSimulation = useCallback(async () => {
    setIsComputing(true)
    setError(null)

    try {
      const totalThickness = params.media.reduce((s, m) => s + m.thickness, 0)
      const gridParams = {
        ...params.grid,
        zRange: [0, totalThickness] as [number, number],
      }

      const requestParams = {
        ...params,
        grid: gridParams,
      }

      const validationResult = validateAllParams(requestParams)
      setValidation({
        valid: validationResult.valid,
        fieldErrors: validationResult.fieldErrors,
      })

      if (!validationResult.valid) {
        throw new Error(`参数校验失败:\n${validationResult.errors.map((e, i) => `${i + 1}. ${e}`).join('\n')}`)
      }

      const response = await fetch('/api/simulate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(requestParams),
      })

      const data = await response.json()

      if (!data.success) {
        throw new Error(data.error || '仿真计算失败')
      }

      setResult(data.data)
      setScanFrames([])
    } catch (err) {
      const message = err instanceof Error ? err.message : '未知错误'
      setError(message)
      setResult(null)
    } finally {
      setIsComputing(false)
    }
  }, [params, setResult, setIsComputing, setError, setValidation, setScanFrames])

  const runScan = useCallback(async () => {
    setIsScanning(true)
    setIsComputing(true)
    setError(null)
    setScanFrames([])
    setCurrentScanIndex(0)

    try {
      const angles: number[] = []
      for (let angle = scanParams.angleStart; angle <= scanParams.angleEnd + 1e-6; angle += scanParams.angleStep) {
        angles.push(Math.round(angle * 10) / 10)
      }

      const frames: ScanFrame[] = []
      const totalThickness = params.media.reduce((s, m) => s + m.thickness, 0)

      for (let i = 0; i < angles.length; i++) {
        const angle = angles[i]

        const requestParams = {
          probe: clampProbeParams(params.probe),
          focus: {
            focalDepth: scanParams.focalDepth,
            deflectionAngle: angle,
          },
          media: params.media,
          grid: {
            ...params.grid,
            zRange: [0, totalThickness] as [number, number],
          },
        }

        const response = await fetch('/api/simulate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(requestParams),
        })

        const data = await response.json()

        if (!data.success) {
          throw new Error(data.error || `角度 ${angle}° 计算失败`)
        }

        frames.push({
          angle,
          result: data.data as SimulateResponse,
        })

        setScanFrames([...frames])
        setCurrentScanIndex(frames.length - 1)

        if (i % 3 === 0) {
          await new Promise((resolve) => setTimeout(resolve, 50))
        }
      }

      if (frames.length > 0) {
        setResult(frames[0].result)
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : '扫描计算失败'
      setError(message)
    } finally {
      setIsScanning(false)
      setIsComputing(false)
    }
  }, [
    params,
    scanParams,
    setScanFrames,
    setCurrentScanIndex,
    setIsScanning,
    setIsComputing,
    setError,
    setResult,
  ])

  useEffect(() => {
    if (isPlaying && scanFrames.length > 0) {
      const interval = 1000 / playSpeed
      playIntervalRef.current = window.setInterval(() => {
        const nextIndex = (currentScanIndex + 1) % scanFrames.length
        setCurrentScanIndex(nextIndex)
        if (scanFrames[nextIndex]) {
          setResult(scanFrames[nextIndex].result)
        }
      }, interval)
    } else if (playIntervalRef.current) {
      clearInterval(playIntervalRef.current)
      playIntervalRef.current = null
    }

    return () => {
      if (playIntervalRef.current) {
        clearInterval(playIntervalRef.current)
        playIntervalRef.current = null
      }
    }
  }, [isPlaying, playSpeed, scanFrames, currentScanIndex, setCurrentScanIndex, setResult])

  useEffect(() => {
    if (scanFrames.length > 0 && scanFrames[currentScanIndex]) {
      setResult(scanFrames[currentScanIndex].result)
    }
  }, [currentScanIndex, scanFrames, setResult])

  const stopPlayback = useCallback(() => {
    setIsPlaying(false)
    if (playIntervalRef.current) {
      clearInterval(playIntervalRef.current)
      playIntervalRef.current = null
    }
  }, [setIsPlaying])

  const getSafeParams = useCallback(() => {
    return {
      probe: clampProbeParams(params.probe),
      focus: clampFocusParams(params.focus),
      media: params.media,
      grid: params.grid,
    }
  }, [params])

  return { runSimulation, runScan, stopPlayback, getSafeParams }
}
