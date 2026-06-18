import { useRef, useEffect, useCallback, useState } from 'react'
import { useSimulationStore } from '@/store/simulationStore'

function viridis(t: number): [number, number, number] {
  const r = Math.round(255 * Math.min(1, Math.max(0,
    -1.269 * t * t * t + 2.614 * t * t - 0.173 * t + 0.267
  )))
  const g = Math.round(255 * Math.min(1, Math.max(0,
    -0.629 * t * t * t + 1.054 * t * t + 0.617 * t + 0.003
  )))
  const b = Math.round(255 * Math.min(1, Math.max(0,
    1.563 * t * t * t - 2.610 * t * t + 1.212 * t + 0.268
  )))
  return [r, g, b]
}

function hot(t: number): [number, number, number] {
  const r = Math.round(255 * Math.min(1, t * 3))
  const g = Math.round(255 * Math.min(1, Math.max(0, t * 3 - 1)))
  const b = Math.round(255 * Math.min(1, Math.max(0, t * 3 - 2)))
  return [r, g, b]
}

function grayscale(t: number): [number, number, number] {
  const v = Math.round(255 * t)
  return [v, v, v]
}

const COLORMAPS = { viridis, hot, grayscale }

export default function HeatmapCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const { result, colormap } = useSimulationStore()
  const [mousePos, setMousePos] = useState<{ x: number; z: number; pressure: number } | null>(null)
  const [dimensions, setDimensions] = useState({ width: 0, height: 0 })
  const containerRef = useRef<HTMLDivElement>(null)

  const PADDING = { top: 30, right: 80, bottom: 40, left: 55 }

  const drawHeatmap = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas || !result) return

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const { pressure, gridX, gridZ, interfaces } = result
    const nz = gridZ.length
    const nx = gridX.length
    const colorFn = COLORMAPS[colormap]

    const plotW = canvas.width - PADDING.left - PADDING.right
    const plotH = canvas.height - PADDING.top - PADDING.bottom

    ctx.fillStyle = '#0a1628'
    ctx.fillRect(0, 0, canvas.width, canvas.height)

    const imageData = ctx.createImageData(nx, nz)
    const data = imageData.data

    for (let iz = 0; iz < nz; iz++) {
      for (let ix = 0; ix < nx; ix++) {
        const val = Math.min(1, Math.max(0, pressure[iz][ix]))
        const [r, g, b] = colorFn(val)
        const idx = (iz * nx + ix) * 4
        data[idx] = r
        data[idx + 1] = g
        data[idx + 2] = b
        data[idx + 3] = 255
      }
    }

    const tempCanvas = document.createElement('canvas')
    tempCanvas.width = nx
    tempCanvas.height = nz
    const tempCtx = tempCanvas.getContext('2d')!
    tempCtx.putImageData(imageData, 0, 0)

    ctx.imageSmoothingEnabled = true
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(tempCanvas, PADDING.left, PADDING.top, plotW, plotH)

    ctx.strokeStyle = '#334155'
    ctx.lineWidth = 1

    const xMin = gridX[0]
    const xMax = gridX[nx - 1]
    const zMin = gridZ[0]
    const zMax = gridZ[nz - 1]

    const numTicksX = 5
    const numTicksZ = 6

    ctx.fillStyle = '#94a3b8'
    ctx.font = '10px JetBrains Mono, monospace'
    ctx.textAlign = 'center'

    for (let i = 0; i <= numTicksX; i++) {
      const t = i / numTicksX
      const x = PADDING.left + t * plotW
      const val = xMin + t * (xMax - xMin)
      ctx.beginPath()
      ctx.moveTo(x, PADDING.top + plotH)
      ctx.lineTo(x, PADDING.top + plotH + 5)
      ctx.stroke()
      ctx.fillText(val.toFixed(0), x, PADDING.top + plotH + 18)
    }

    ctx.textAlign = 'right'
    for (let i = 0; i <= numTicksZ; i++) {
      const t = i / numTicksZ
      const y = PADDING.top + t * plotH
      const val = zMin + t * (zMax - zMin)
      ctx.beginPath()
      ctx.moveTo(PADDING.left - 5, y)
      ctx.lineTo(PADDING.left, y)
      ctx.stroke()
      ctx.fillText(val.toFixed(0), PADDING.left - 8, y + 3)
    }

    ctx.fillStyle = '#94a3b8'
    ctx.font = '11px JetBrains Mono, monospace'
    ctx.textAlign = 'center'
    ctx.fillText('X (mm)', PADDING.left + plotW / 2, canvas.height - 4)
    ctx.save()
    ctx.translate(12, PADDING.top + plotH / 2)
    ctx.rotate(-Math.PI / 2)
    ctx.fillText('Z (mm)', 0, 0)
    ctx.restore()

    ctx.setLineDash([6, 4])
    ctx.lineWidth = 1.5

    interfaces.forEach((zInt) => {
      if (zInt >= zMin && zInt <= zMax) {
        const t = (zInt - zMin) / (zMax - zMin)
        const y = PADDING.top + t * plotH
        ctx.strokeStyle = 'rgba(255, 200, 50, 0.6)'
        ctx.beginPath()
        ctx.moveTo(PADDING.left, y)
        ctx.lineTo(PADDING.left + plotW, y)
        ctx.stroke()

        ctx.fillStyle = 'rgba(255, 200, 50, 0.8)'
        ctx.font = '9px JetBrains Mono, monospace'
        ctx.textAlign = 'left'
        ctx.fillText(`界面 ${zInt.toFixed(0)}mm`, PADDING.left + 4, y - 3)
      }
    })
    ctx.setLineDash([])

    const barH = plotH * 0.6
    const barW = 12
    const barX = PADDING.left + plotW + 20
    const barY = PADDING.top + (plotH - barH) / 2

    for (let i = 0; i < barH; i++) {
      const t = 1 - i / barH
      const [r, g, b] = colorFn(t)
      ctx.fillStyle = `rgb(${r},${g},${b})`
      ctx.fillRect(barX, barY + i, barW, 1)
    }

    ctx.strokeStyle = '#334155'
    ctx.lineWidth = 1
    ctx.strokeRect(barX, barY, barW, barH)

    ctx.fillStyle = '#94a3b8'
    ctx.font = '9px JetBrains Mono, monospace'
    ctx.textAlign = 'left'
    ctx.fillText('1.0', barX + barW + 4, barY + 4)
    ctx.fillText('0.5', barX + barW + 4, barY + barH / 2 + 3)
    ctx.fillText('0.0', barX + barW + 4, barY + barH + 3)

    ctx.fillStyle = '#64748b'
    ctx.font = '9px JetBrains Mono, monospace'
    ctx.textAlign = 'center'
    ctx.save()
    ctx.translate(barX + barW + 30, barY + barH / 2)
    ctx.rotate(-Math.PI / 2)
    ctx.fillText('归一化声压', 0, 0)
    ctx.restore()

  }, [result, colormap])

  useEffect(() => {
    drawHeatmap()
  }, [drawHeatmap])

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
    drawHeatmap()
  }, [dimensions, drawHeatmap])

  const handleMouseMove = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!result) return
    const canvas = canvasRef.current
    if (!canvas) return

    const rect = canvas.getBoundingClientRect()
    const x = e.clientX - rect.left
    const y = e.clientY - rect.top

    const plotW = dimensions.width - PADDING.left - PADDING.right
    const plotH = dimensions.height - PADDING.top - PADDING.bottom

    if (x < PADDING.left || x > PADDING.left + plotW || y < PADDING.top || y > PADDING.top + plotH) {
      setMousePos(null)
      return
    }

    const tx = (x - PADDING.left) / plotW
    const tz = (y - PADDING.top) / plotH

    const ix = Math.round(tx * (result.gridX.length - 1))
    const iz = Math.round(tz * (result.gridZ.length - 1))

    if (ix >= 0 && ix < result.gridX.length && iz >= 0 && iz < result.gridZ.length) {
      setMousePos({
        x: result.gridX[ix],
        z: result.gridZ[iz],
        pressure: result.pressure[iz][ix],
      })
    }
  }, [result, dimensions])

  const handleMouseLeave = useCallback(() => {
    setMousePos(null)
  }, [])

  if (!result) {
    return (
      <div ref={containerRef} className="w-full h-full flex items-center justify-center bg-[#0a1628] rounded-xl border border-[#334155]">
        <div className="text-center space-y-3">
          <div className="w-16 h-16 mx-auto rounded-full border-2 border-dashed border-[#334155] flex items-center justify-center">
            <div className="w-3 h-3 rounded-full bg-[#00e5a0] animate-pulse" />
          </div>
          <p className="text-[#64748b] text-sm">设置参数后点击「开始仿真」</p>
          <p className="text-[#475569] text-xs">声场热力图将在此显示</p>
        </div>
      </div>
    )
  }

  return (
    <div className="w-full h-full relative">
      <div ref={containerRef} className="w-full h-full">
        <canvas
          ref={canvasRef}
          onMouseMove={handleMouseMove}
          onMouseLeave={handleMouseLeave}
          className="cursor-crosshair"
        />
      </div>
      {mousePos && (
        <div className="absolute top-2 right-2 bg-[#1e293b]/90 backdrop-blur-sm rounded-lg border border-[#334155] px-3 py-2 pointer-events-none">
          <p className="text-[10px] text-[#64748b]">坐标</p>
          <p className="text-xs font-mono text-[#e2e8f0]">
            X: {mousePos.x.toFixed(1)} mm &nbsp; Z: {mousePos.z.toFixed(1)} mm
          </p>
          <p className="text-xs font-mono text-[#00e5a0]">
            声压: {mousePos.pressure.toFixed(4)}
          </p>
        </div>
      )}
    </div>
  )
}
