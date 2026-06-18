import { useRef, useEffect, useCallback, useState, useMemo } from 'react'
import { useSimulationStore } from '@/store/simulationStore'
import type { SimulateResponse, MediumLayer } from '../../shared/types'

interface AScanCanvasProps {
  result: SimulateResponse
  media: MediumLayer[]
}

export default function AScanCanvas({ result, media }: AScanCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const [dimensions, setDimensions] = useState({ width: 0, height: 0 })
  const { aScanX, setAScanX } = useSimulationStore()

  const PADDING = { top: 25, right: 20, bottom: 35, left: 50 }

  const { aScanData, simulatedAScan } = useMemo(() => {
    const { pressure, gridX, gridZ, interfaces } = result
    const nx = gridX.length
    const nz = gridZ.length

    const ixRaw = ((aScanX - gridX[0]) / (gridX[nx - 1] - gridX[0])) * (nx - 1)
    const clampedIx = Math.max(0, Math.min(nx - 1, Math.round(ixRaw)))

    const time: number[] = []
    const amplitude: number[] = []

    const firstVelocity = media[0].velocity
    const frequency_Hz = useSimulationStore.getState().params.probe.frequency * 1e6

    for (let iz = 0; iz < nz; iz++) {
      const z = gridZ[iz]
      const t = (2 * z * 1e-3) / firstVelocity
      time.push(t * 1e6)
      amplitude.push(pressure[iz][clampedIx])
    }

    const simulatedTime: number[] = []
    const simulatedAmp: number[] = []

    for (let iz = 0; iz < nz; iz++) {
      const z = gridZ[iz]
      let totalTime = 0
      let cumZ = 0

      for (let i = 0; i < media.length; i++) {
        if (z <= cumZ + media[i].thickness) {
          const dzInLayer = z - cumZ
          totalTime += dzInLayer * 1e-3 / media[i].velocity
          break
        } else {
          totalTime += media[i].thickness * 1e-3 / media[i].velocity
          cumZ += media[i].thickness
        }
      }

      simulatedTime.push(totalTime * 2 * 1e6)

      const pulseT = simulatedTime[iz] * 1e-6
      const centerFreq = frequency_Hz
      const pulseWidth = 3 / centerFreq
      const gaussian = Math.exp(-Math.pow((pulseT - simulatedTime[iz] * 1e-6), 2) / (2 * pulseWidth * pulseWidth))
      const sinWave = Math.sin(2 * Math.PI * centerFreq * pulseT)
      simulatedAmp.push(amplitude[iz] * gaussian * sinWave)
    }

    return {
      aScanData: { time, amplitude },
      simulatedAScan: { time: simulatedTime, amplitude: simulatedAmp },
    }
  }, [result, aScanX, media])

  const drawWaveform = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const time = aScanData.time
    const amplitude = aScanData.amplitude
    const simTime = simulatedAScan.time
    const simAmp = simulatedAScan.amplitude
    const { interfaces } = result

    const plotW = canvas.width - PADDING.left - PADDING.right
    const plotH = canvas.height - PADDING.top - PADDING.bottom

    ctx.fillStyle = '#0a1628'
    ctx.fillRect(0, 0, canvas.width, canvas.height)

    ctx.strokeStyle = '#334155'
    ctx.lineWidth = 1

    const maxTime = Math.max(...time)
    const maxAmp = 1.0

    const numTicksX = 5
    const numTicksY = 5

    ctx.fillStyle = '#64748b'
    ctx.font = '10px JetBrains Mono, monospace'
    ctx.textAlign = 'center'

    for (let i = 0; i <= numTicksX; i++) {
      const t = i / numTicksX
      const x = PADDING.left + t * plotW
      const val = t * maxTime
      ctx.beginPath()
      ctx.moveTo(x, PADDING.top)
      ctx.lineTo(x, PADDING.top + plotH)
      ctx.stroke()
      ctx.fillText(val.toFixed(0), x, PADDING.top + plotH + 18)
    }

    ctx.textAlign = 'right'
    for (let i = 0; i <= numTicksY; i++) {
      const t = i / numTicksY
      const y = PADDING.top + t * plotH
      const val = maxAmp * (1 - t)
      ctx.beginPath()
      ctx.moveTo(PADDING.left, y)
      ctx.lineTo(PADDING.left + plotW, y)
      ctx.stroke()
      ctx.fillText(val.toFixed(1), PADDING.left - 8, y + 3)
    }

    ctx.strokeStyle = 'rgba(255, 100, 100, 0.8)'
    ctx.lineWidth = 2
    ctx.beginPath()
    for (let i = 0; i < simTime.length; i++) {
      const t = simTime[i] / maxTime
      const x = PADDING.left + t * plotW
      const y = PADDING.top + (0.5 - simAmp[i] * 0.4) * plotH
      if (i === 0) {
        ctx.moveTo(x, y)
      } else {
        ctx.lineTo(x, y)
      }
    }
    ctx.stroke()

    ctx.strokeStyle = '#00e5a0'
    ctx.lineWidth = 1.5
    ctx.beginPath()
    for (let i = 0; i < time.length; i++) {
      const t = time[i] / maxTime
      const x = PADDING.left + t * plotW
      const y = PADDING.top + (1 - amplitude[i]) * plotH
      if (i === 0) {
        ctx.moveTo(x, y)
      } else {
        ctx.lineTo(x, y)
      }
    }
    ctx.stroke()

    ctx.setLineDash([4, 3])
    ctx.lineWidth = 1
    const firstVelocity = media[0].velocity

    interfaces.forEach((zInt, idx) => {
      const tVal = (2 * zInt * 1e-3) / firstVelocity * 1e6
      if (tVal >= 0 && tVal <= maxTime) {
        const x = PADDING.left + (tVal / maxTime) * plotW
        ctx.strokeStyle = 'rgba(255, 200, 50, 0.6)'
        ctx.beginPath()
        ctx.moveTo(x, PADDING.top)
        ctx.lineTo(x, PADDING.top + plotH)
        ctx.stroke()

        ctx.fillStyle = 'rgba(255, 200, 50, 0.8)'
        ctx.font = '9px JetBrains Mono, monospace'
        ctx.textAlign = 'left'
        ctx.fillText(`${media[idx + 1]?.name || '界面'}`, x + 4, PADDING.top + 12)
      }
    })
    ctx.setLineDash([])

    ctx.fillStyle = '#94a3b8'
    ctx.font = '11px JetBrains Mono, monospace'
    ctx.textAlign = 'center'
    ctx.fillText('时间 (μs)', PADDING.left + plotW / 2, canvas.height - 8)

    ctx.save()
    ctx.translate(12, PADDING.top + plotH / 2)
    ctx.rotate(-Math.PI / 2)
    ctx.fillText('幅值', 0, 0)
    ctx.restore()

    ctx.font = '10px JetBrains Mono, monospace'
    ctx.textAlign = 'left'
    ctx.fillStyle = '#00e5a0'
    ctx.fillText('● 仿真A扫声压', PADDING.left + 10, PADDING.top + 15)
    ctx.fillStyle = 'rgba(255, 100, 100, 0.8)'
    ctx.fillText('● 模拟回波', PADDING.left + 130, PADDING.top + 15)

    ctx.fillStyle = '#64748b'
    ctx.font = '10px JetBrains Mono, monospace'
    ctx.fillText(`X = ${aScanX.toFixed(1)} mm`, PADDING.left + plotW - 100, PADDING.top + 15)

  }, [aScanData, simulatedAScan, result, media, aScanX])

  useEffect(() => {
    drawWaveform()
  }, [drawWaveform])

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width, height } = entry.contentRect
        if (width > 0 && height > 0) {
          setDimensions({ width: Math.floor(width), height: Math.floor(height) })
        }
      }
    })

    observer.observe(container)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const dpr = window.devicePixelRatio || 1
    canvas.width = dimensions.width * dpr
    canvas.height = dimensions.height * dpr
    canvas.style.width = `${dimensions.width}px`
    canvas.style.height = `${dimensions.height}px`
    const ctx = canvas.getContext('2d')
    if (ctx) ctx.scale(dpr, dpr)
    drawWaveform()
  }, [dimensions, drawWaveform])

  const handleClick = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current
    if (!canvas) return

    const rect = canvas.getBoundingClientRect()
    const x = e.clientX - rect.left

    const plotW = dimensions.width - PADDING.left - PADDING.right
    if (x >= PADDING.left && x <= PADDING.left + plotW) {
      const t = (x - PADDING.left) / plotW
      const maxTime = Math.max(...aScanData.time)
      const timeVal = t * maxTime
      const firstVelocity = media[0].velocity
      const depth = (timeVal * 1e-6 * firstVelocity) / 2 * 1e3
      setAScanX(depth)
    }
  }, [dimensions, aScanData, media, setAScanX])

  return (
    <div ref={containerRef} className="w-full h-full">
      <canvas
        ref={canvasRef}
        onClick={handleClick}
        className="cursor-pointer"
      />
    </div>
  )
}
