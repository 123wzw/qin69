import type { SimulateResponse } from '../../shared/types'
import type { MediumLayer, ProbeParams, FocusParams } from '../../shared/types'

interface ExportParams {
  result: SimulateResponse
  media: MediumLayer[]
  probe: ProbeParams
  focus: FocusParams
  colormap: 'viridis' | 'hot' | 'grayscale'
  currentAngle?: number
  aScanData?: {
    time: number[]
    amplitude: number[]
    simulated: {
      time: number[]
      amplitude: number[]
    }
  }
  aScanX?: number
}

function viridis(t: number): [number, number, number] {
  const r = Math.round(255 * Math.min(1, Math.max(0, -1.269 * t * t * t + 2.614 * t * t - 0.173 * t + 0.267)))
  const g = Math.round(255 * Math.min(1, Math.max(0, -0.629 * t * t * t + 1.054 * t * t + 0.617 * t + 0.003)))
  const b = Math.round(255 * Math.min(1, Math.max(0, 1.563 * t * t * t - 2.610 * t * t + 1.212 * t + 0.268)))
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

function wrapText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = text.split('\n')
  const lines: string[] = []
  for (const word of words) {
    if (ctx.measureText(word).width <= maxWidth) {
      lines.push(word)
    } else {
      let currentLine = ''
      const chars = word.split('')
      for (const char of chars) {
        const testLine = currentLine + char
        if (ctx.measureText(testLine).width <= maxWidth) {
          currentLine = testLine
        } else {
          lines.push(currentLine)
          currentLine = char
        }
      }
      if (currentLine) lines.push(currentLine)
    }
  }
  return lines
}

export async function exportToPNG(params: ExportParams): Promise<void> {
  const { result, media, probe, focus, colormap, currentAngle, aScanData, aScanX = 0 } = params

  const canvas = document.createElement('canvas')
  const DPI_SCALE = 2
  const PAGE_W = 1200 * DPI_SCALE
  const PAGE_H = 1600 * DPI_SCALE
  canvas.width = PAGE_W
  canvas.height = PAGE_H

  const ctx = canvas.getContext('2d')!
  ctx.scale(DPI_SCALE, DPI_SCALE)

  ctx.fillStyle = '#0a1628'
  ctx.fillRect(0, 0, PAGE_W, PAGE_H)

  ctx.fillStyle = '#e2e8f0'
  ctx.font = 'bold 24px "JetBrains Mono", "Noto Sans SC", monospace'
  ctx.textAlign = 'center'
  ctx.fillText('超声相控阵声场仿真报告', PAGE_W / (2 * DPI_SCALE), 45)

  ctx.font = '12px "JetBrains Mono", monospace'
  ctx.fillStyle = '#64748b'
  const dateStr = new Date().toLocaleString('zh-CN')
  ctx.fillText(`生成时间: ${dateStr}`, PAGE_W / (2 * DPI_SCALE), 70)

  const PADDING = 40
  const heatmapY = 100
  const heatmapW = PAGE_W / DPI_SCALE - PADDING * 2
  const heatmapH = 450
  const PLOT_PADDING = { top: 30, right: 70, bottom: 40, left: 55 }

  const { pressure, gridX, gridZ, interfaces } = result
  const nz = gridZ.length
  const nx = gridX.length
  const colorFn = COLORMAPS[colormap]

  const plotW = heatmapW - PLOT_PADDING.left - PLOT_PADDING.right
  const plotH = heatmapH - PLOT_PADDING.top - PLOT_PADDING.bottom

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
  ctx.drawImage(
    tempCanvas,
    PADDING + PLOT_PADDING.left,
    heatmapY + PLOT_PADDING.top,
    plotW,
    plotH
  )

  ctx.strokeStyle = '#334155'
  ctx.lineWidth = 1
  const xMin = gridX[0]
  const xMax = gridX[nx - 1]
  const zMin = gridZ[0]
  const zMax = gridZ[nz - 1]

  ctx.fillStyle = '#94a3b8'
  ctx.font = '11px "JetBrains Mono", monospace'
  ctx.textAlign = 'center'

  const numTicksX = 5
  for (let i = 0; i <= numTicksX; i++) {
    const t = i / numTicksX
    const x = PADDING + PLOT_PADDING.left + t * plotW
    const val = xMin + t * (xMax - xMin)
    ctx.beginPath()
    ctx.moveTo(x, heatmapY + PLOT_PADDING.top + plotH)
    ctx.lineTo(x, heatmapY + PLOT_PADDING.top + plotH + 5)
    ctx.stroke()
    ctx.fillText(val.toFixed(0), x, heatmapY + PLOT_PADDING.top + plotH + 18)
  }

  ctx.textAlign = 'right'
  const numTicksZ = 6
  for (let i = 0; i <= numTicksZ; i++) {
    const t = i / numTicksZ
    const y = heatmapY + PLOT_PADDING.top + t * plotH
    const val = zMin + t * (zMax - zMin)
    ctx.beginPath()
    ctx.moveTo(PADDING + PLOT_PADDING.left - 5, y)
    ctx.lineTo(PADDING + PLOT_PADDING.left, y)
    ctx.stroke()
    ctx.fillText(val.toFixed(0), PADDING + PLOT_PADDING.left - 8, y + 3)
  }

  ctx.fillStyle = '#94a3b8'
  ctx.font = '12px "JetBrains Mono", monospace'
  ctx.textAlign = 'center'
  ctx.fillText('X (mm)', PADDING + PLOT_PADDING.left + plotW / 2, heatmapY + heatmapH - 8)

  ctx.save()
  ctx.translate(PADDING + 15, heatmapY + PLOT_PADDING.top + plotH / 2)
  ctx.rotate(-Math.PI / 2)
  ctx.fillText('Z (mm)', 0, 0)
  ctx.restore()

  ctx.setLineDash([6, 4])
  ctx.lineWidth = 1.5
  interfaces.forEach((zInt) => {
    if (zInt >= zMin && zInt <= zMax) {
      const t = (zInt - zMin) / (zMax - zMin)
      const y = heatmapY + PLOT_PADDING.top + t * plotH
      ctx.strokeStyle = 'rgba(255, 200, 50, 0.7)'
      ctx.beginPath()
      ctx.moveTo(PADDING + PLOT_PADDING.left, y)
      ctx.lineTo(PADDING + PLOT_PADDING.left + plotW, y)
      ctx.stroke()

      ctx.fillStyle = 'rgba(255, 200, 50, 0.9)'
      ctx.font = '10px "JetBrains Mono", monospace'
      ctx.textAlign = 'left'
      ctx.fillText(`界面 ${zInt.toFixed(0)}mm`, PADDING + PLOT_PADDING.left + 4, y - 3)
    }
  })
  ctx.setLineDash([])

  const barH = plotH * 0.6
  const barW = 14
  const barX = PADDING + PLOT_PADDING.left + plotW + 20
  const barY = heatmapY + PLOT_PADDING.top + (plotH - barH) / 2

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
  ctx.font = '10px "JetBrains Mono", monospace'
  ctx.textAlign = 'left'
  ctx.fillText('1.0', barX + barW + 6, barY + 4)
  ctx.fillText('0.5', barX + barW + 6, barY + barH / 2 + 3)
  ctx.fillText('0.0', barX + barW + 6, barY + barH + 3)

  ctx.fillStyle = '#e2e8f0'
  ctx.font = 'bold 14px "JetBrains Mono", monospace'
  ctx.textAlign = 'left'
  ctx.fillText('声压热力图', PADDING, heatmapY - 10)

  if (currentAngle !== undefined) {
    ctx.fillStyle = '#00e5a0'
    ctx.fillText(`偏转角度: ${currentAngle.toFixed(1)}°`, PADDING + 140, heatmapY - 10)
  }

  if (aScanData) {
    const aScanY = heatmapY + heatmapH + 30
    const aScanH = 250

    ctx.fillStyle = '#e2e8f0'
    ctx.font = 'bold 14px "JetBrains Mono", monospace'
    ctx.fillText('A 扫描波形对比', PADDING, aScanY - 10)

    const aScanPlotW = plotW
    const aScanPlotH = aScanH - PLOT_PADDING.top - PLOT_PADDING.bottom
    const maxTime = Math.max(...aScanData.time)

    ctx.strokeStyle = '#334155'
    ctx.lineWidth = 1

    for (let i = 0; i <= 5; i++) {
      const t = i / 5
      const x = PADDING + PLOT_PADDING.left + t * aScanPlotW
      const val = t * maxTime
      ctx.beginPath()
      ctx.moveTo(x, aScanY + PLOT_PADDING.top)
      ctx.lineTo(x, aScanY + PLOT_PADDING.top + aScanPlotH)
      ctx.stroke()
      ctx.fillStyle = '#64748b'
      ctx.font = '10px "JetBrains Mono", monospace'
      ctx.textAlign = 'center'
      ctx.fillText(val.toFixed(0), x, aScanY + PLOT_PADDING.top + aScanPlotH + 18)
    }

    for (let i = 0; i <= 5; i++) {
      const t = i / 5
      const y = aScanY + PLOT_PADDING.top + t * aScanPlotH
      const val = 1 - t
      ctx.beginPath()
      ctx.moveTo(PADDING + PLOT_PADDING.left, y)
      ctx.lineTo(PADDING + PLOT_PADDING.left + aScanPlotW, y)
      ctx.stroke()
      ctx.fillStyle = '#64748b'
      ctx.font = '10px "JetBrains Mono", monospace'
      ctx.textAlign = 'right'
      ctx.fillText(val.toFixed(1), PADDING + PLOT_PADDING.left - 8, y + 3)
    }

    ctx.strokeStyle = 'rgba(255, 100, 100, 0.8)'
    ctx.lineWidth = 2
    ctx.beginPath()
    for (let i = 0; i < aScanData.simulated.time.length; i++) {
      const t = aScanData.simulated.time[i] / maxTime
      const x = PADDING + PLOT_PADDING.left + t * aScanPlotW
      const y = aScanY + PLOT_PADDING.top + (0.5 - aScanData.simulated.amplitude[i] * 0.4) * aScanPlotH
      if (i === 0) ctx.moveTo(x, y)
      else ctx.lineTo(x, y)
    }
    ctx.stroke()

    ctx.strokeStyle = '#00e5a0'
    ctx.lineWidth = 1.5
    ctx.beginPath()
    for (let i = 0; i < aScanData.time.length; i++) {
      const t = aScanData.time[i] / maxTime
      const x = PADDING + PLOT_PADDING.left + t * aScanPlotW
      const y = aScanY + PLOT_PADDING.top + (1 - aScanData.amplitude[i]) * aScanPlotH
      if (i === 0) ctx.moveTo(x, y)
      else ctx.lineTo(x, y)
    }
    ctx.stroke()

    ctx.font = '11px "JetBrains Mono", monospace'
    ctx.fillStyle = '#00e5a0'
    ctx.fillText('● 仿真A扫声压', PADDING + PLOT_PADDING.left + 10, aScanY + PLOT_PADDING.top + 15)
    ctx.fillStyle = 'rgba(255, 100, 100, 0.8)'
    ctx.fillText('● 模拟回波', PADDING + PLOT_PADDING.left + 150, aScanY + PLOT_PADDING.top + 15)
    ctx.fillStyle = '#64748b'
    ctx.fillText(`X = ${aScanX.toFixed(1)} mm`, PADDING + PLOT_PADDING.left + aScanPlotW - 100, aScanY + PLOT_PADDING.top + 15)

    ctx.fillStyle = '#94a3b8'
    ctx.font = '12px "JetBrains Mono", monospace'
    ctx.textAlign = 'center'
    ctx.fillText('时间 (μs)', PADDING + PLOT_PADDING.left + aScanPlotW / 2, aScanY + aScanH - 8)

    ctx.save()
    ctx.translate(PADDING + 15, aScanY + PLOT_PADDING.top + aScanPlotH / 2)
    ctx.rotate(-Math.PI / 2)
    ctx.fillText('幅值', 0, 0)
    ctx.restore()
  }

  const paramsY = (aScanData ? 880 : 600)
  ctx.fillStyle = '#e2e8f0'
  ctx.font = 'bold 14px "JetBrains Mono", monospace'
  ctx.textAlign = 'left'
  ctx.fillText('参数设置', PADDING, paramsY)

  ctx.font = '11px "JetBrains Mono", monospace'
  ctx.fillStyle = '#94a3b8'

  const col1X = PADDING
  const col2X = PADDING + 280
  const col3X = PADDING + 560
  const rowH = 22

  ctx.fillStyle = '#00e5a0'
  ctx.fillText('探头参数', col1X, paramsY + 30)
  ctx.fillStyle = '#e2e8f0'
  ctx.fillText(`阵元数量: ${probe.elementCount}`, col1X, paramsY + 30 + rowH)
  ctx.fillText(`阵元间距: ${probe.pitch.toFixed(2)} mm`, col1X, paramsY + 30 + rowH * 2)
  ctx.fillText(`中心频率: ${probe.frequency.toFixed(1)} MHz`, col1X, paramsY + 30 + rowH * 3)
  ctx.fillText(`阵列孔径: ${((probe.elementCount - 1) * probe.pitch).toFixed(1)} mm`, col1X, paramsY + 30 + rowH * 4)

  ctx.fillStyle = '#00e5a0'
  ctx.fillText('聚焦法则', col2X, paramsY + 30)
  ctx.fillStyle = '#e2e8f0'
  ctx.fillText(`焦距: ${focus.focalDepth.toFixed(1)} mm`, col2X, paramsY + 30 + rowH)
  ctx.fillText(`偏转角度: ${focus.deflectionAngle.toFixed(1)}°`, col2X, paramsY + 30 + rowH * 2)

  ctx.fillStyle = '#00e5a0'
  ctx.fillText('介质参数', col3X, paramsY + 30)
  media.forEach((layer, idx) => {
    ctx.fillStyle = '#e2e8f0'
    ctx.fillText(
      `${idx + 1}. ${layer.name}: ${layer.velocity}m/s, ${layer.density}kg/m³, ${layer.thickness}mm`,
      col3X,
      paramsY + 30 + rowH * (idx + 1)
    )
  })

  if (result.focalPoint) {
    const resultY = paramsY + 30 + rowH * (Math.max(5, media.length + 2))
    ctx.fillStyle = '#00e5a0'
    ctx.font = 'bold 14px "JetBrains Mono", monospace'
    ctx.fillText('仿真结果', PADDING, resultY)

    ctx.font = '11px "JetBrains Mono", monospace'
    ctx.fillStyle = '#e2e8f0'
    ctx.fillText(`焦点位置: (${result.focalPoint.x.toFixed(2)}, ${result.focalPoint.z.toFixed(2)}) mm`, PADDING, resultY + 25)
    ctx.fillText(`最大声压: ${result.maxPressure.toFixed(4)}`, PADDING, resultY + 25 + rowH)
    ctx.fillText(`-6dB声束宽度: ${result.beamWidth6dB.toFixed(2)} mm`, PADDING, resultY + 25 + rowH * 2)
    ctx.fillText(`网格尺寸: ${nx} × ${nz}`, PADDING + 280, resultY + 25)
    ctx.fillText(`色图: ${colormap}`, PADDING + 280, resultY + 25 + rowH)
  }

  ctx.fillStyle = '#334155'
  ctx.font = '10px "JetBrains Mono", monospace'
  ctx.textAlign = 'center'
  ctx.fillText('超声相控阵声场仿真工具 - Phased Array Ultrasonic Simulator', PAGE_W / (2 * DPI_SCALE), PAGE_H / DPI_SCALE - 20)

  return new Promise((resolve) => {
    canvas.toBlob((blob) => {
      if (blob) {
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = `声场仿真报告_${Date.now()}.png`
        document.body.appendChild(a)
        a.click()
        document.body.removeChild(a)
        URL.revokeObjectURL(url)
      }
      resolve()
    }, 'image/png', 0.95)
  })
}
