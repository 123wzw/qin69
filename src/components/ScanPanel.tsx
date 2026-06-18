import { useSimulationStore } from '@/store/simulationStore'
import { useSimulation } from '@/hooks/useSimulation'
import { Scan, Play, Pause, SkipBack, SkipForward, RotateCcw, Download, Zap } from 'lucide-react'

export default function ScanPanel() {
  const { runScan } = useSimulation()
  const {
    scanParams,
    setScanParams,
    scanFrames,
    currentScanIndex,
    isScanning,
    isComputing,
    isPlaying,
    playSpeed,
    setPlaySpeed,
    setResult,
    setScanFrames,
    setCurrentScanIndex,
    params,
    colormap,
    aScanX,
  } = useSimulationStore()

  const totalFrames = scanFrames.length
  const currentAngle = totalFrames > 0 ? scanFrames[currentScanIndex]?.angle : 0

  const numSteps = Math.max(
    1,
    Math.floor((scanParams.angleEnd - scanParams.angleStart) / scanParams.angleStep) + 1
  )

  return (
    <div className="bg-[#1e293b]/80 backdrop-blur-sm rounded-xl border border-[#334155] p-4 space-y-4">
      <div className="flex items-center gap-2 mb-1">
        <Scan className="w-4 h-4 text-[#00e5a0]" />
        <h3 className="text-sm font-semibold text-[#e2e8f0] tracking-wide uppercase">动态扫描</h3>
      </div>

      <div className="space-y-3">
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="text-[10px] text-[#64748b] mb-1 block">起始角度 (°)</label>
            <input
              type="number"
              min={-89}
              max={89}
              step={1}
              value={scanParams.angleStart}
              onChange={(e) => setScanParams({ angleStart: Number(e.target.value) })}
              disabled={isScanning || isPlaying}
              className="w-full bg-[#0f172a] text-[#e2e8f0] text-xs px-2 py-1.5 rounded border border-[#334155]
                focus:border-[#00e5a0] focus:outline-none font-mono
                disabled:opacity-50 disabled:cursor-not-allowed"
            />
          </div>
          <div>
            <label className="text-[10px] text-[#64748b] mb-1 block">终止角度 (°)</label>
            <input
              type="number"
              min={-89}
              max={89}
              step={1}
              value={scanParams.angleEnd}
              onChange={(e) => setScanParams({ angleEnd: Number(e.target.value) })}
              disabled={isScanning || isPlaying}
              className="w-full bg-[#0f172a] text-[#e2e8f0] text-xs px-2 py-1.5 rounded border border-[#334155]
                focus:border-[#00e5a0] focus:outline-none font-mono
                disabled:opacity-50 disabled:cursor-not-allowed"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="text-[10px] text-[#64748b] mb-1 block">步进角度 (°)</label>
            <input
              type="number"
              min={0.5}
              max={30}
              step={0.5}
              value={scanParams.angleStep}
              onChange={(e) => setScanParams({ angleStep: Number(e.target.value) })}
              disabled={isScanning || isPlaying}
              className="w-full bg-[#0f172a] text-[#e2e8f0] text-xs px-2 py-1.5 rounded border border-[#334155]
                focus:border-[#00e5a0] focus:outline-none font-mono
                disabled:opacity-50 disabled:cursor-not-allowed"
            />
          </div>
          <div>
            <label className="text-[10px] text-[#64748b] mb-1 block">聚焦深度 (mm)</label>
            <input
              type="number"
              min={1}
              max={1000}
              step={1}
              value={scanParams.focalDepth}
              onChange={(e) => setScanParams({ focalDepth: Number(e.target.value) })}
              disabled={isScanning || isPlaying}
              className="w-full bg-[#0f172a] text-[#e2e8f0] text-xs px-2 py-1.5 rounded border border-[#334155]
                focus:border-[#00e5a0] focus:outline-none font-mono
                disabled:opacity-50 disabled:cursor-not-allowed"
            />
          </div>
        </div>

        <div className="pt-2 border-t border-[#334155]">
          <p className="text-[10px] text-[#64748b] mb-1">扫描计划</p>
          <div className="flex justify-between text-xs font-mono">
            <span className="text-[#94a3b8]">帧数量:</span>
            <span className="text-[#00e5a0]">{numSteps} 帧</span>
          </div>
          <div className="flex justify-between text-xs font-mono">
            <span className="text-[#94a3b8]">估计时间:</span>
            <span className="text-[#e2e8f0]">~{(numSteps * 0.3).toFixed(1)}s</span>
          </div>
        </div>
      </div>

      {totalFrames > 0 && (
        <div className="pt-3 border-t border-[#334155] space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-[10px] text-[#64748b]">播放控制</p>
            <span className="text-xs font-mono text-[#00e5a0]">
              θ = {currentAngle.toFixed(1)}°
            </span>
          </div>

          <div className="flex items-center justify-center gap-1">
            <button
              onClick={() => useSimulationStore.getState().setCurrentScanIndex(0)}
              disabled={isScanning || totalFrames === 0}
              className="p-1.5 rounded-lg text-[#94a3b8] hover:text-[#00e5a0] hover:bg-[#00e5a0]/10
                disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              title="第一帧"
            >
              <SkipBack className="w-4 h-4" />
            </button>

            <button
              onClick={() => {
                const { currentScanIndex, scanFrames, setCurrentScanIndex } = useSimulationStore.getState()
                const newIdx = Math.max(0, currentScanIndex - 1)
                setCurrentScanIndex(newIdx)
              }}
              disabled={isScanning || currentScanIndex === 0}
              className="p-1.5 rounded-lg text-[#94a3b8] hover:text-[#00e5a0] hover:bg-[#00e5a0]/10
                disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              title="上一帧"
            >
              <SkipBack className="w-4 h-4" />
            </button>

            <button
              onClick={() => useSimulationStore.getState().setIsPlaying(!isPlaying)}
              disabled={isScanning || totalFrames === 0}
              className={`p-2 rounded-lg transition-all ${
                isPlaying
                  ? 'bg-[#00e5a0]/20 text-[#00e5a0] border border-[#00e5a0]/40'
                  : 'text-[#94a3b8] hover:text-[#00e5a0] hover:bg-[#00e5a0]/10'
              } disabled:opacity-40 disabled:cursor-not-allowed`}
              title={isPlaying ? '暂停' : '播放'}
            >
              {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
            </button>

            <button
              onClick={() => {
                const { currentScanIndex, scanFrames, setCurrentScanIndex } = useSimulationStore.getState()
                const newIdx = Math.min(scanFrames.length - 1, currentScanIndex + 1)
                setCurrentScanIndex(newIdx)
              }}
              disabled={isScanning || currentScanIndex >= totalFrames - 1}
              className="p-1.5 rounded-lg text-[#94a3b8] hover:text-[#00e5a0] hover:bg-[#00e5a0]/10
                disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              title="下一帧"
            >
              <SkipForward className="w-4 h-4" />
            </button>

            <button
              onClick={() => useSimulationStore.getState().setCurrentScanIndex(totalFrames - 1)}
              disabled={isScanning || totalFrames === 0}
              className="p-1.5 rounded-lg text-[#94a3b8] hover:text-[#00e5a0] hover:bg-[#00e5a0]/10
                disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              title="最后一帧"
            >
              <SkipForward className="w-4 h-4" />
            </button>
          </div>

          <div className="space-y-1">
            <input
              type="range"
              min={0}
              max={totalFrames - 1}
              step={1}
              value={currentScanIndex}
              onChange={(e) => useSimulationStore.getState().setCurrentScanIndex(Number(e.target.value))}
              disabled={isScanning}
              className="w-full h-1.5 bg-[#334155] rounded-full appearance-none cursor-pointer
                [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3 [&::-webkit-slider-thumb]:h-3
                [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-[#00e5a0]
                disabled:opacity-50"
            />
            <div className="flex justify-between text-[9px] font-mono text-[#64748b]">
              <span>{scanParams.angleStart}°</span>
              <span>帧 {currentScanIndex + 1}/{totalFrames}</span>
              <span>{scanParams.angleEnd}°</span>
            </div>
          </div>

          <div className="pt-2 border-t border-[#334155]/50">
            <label className="text-[10px] text-[#64748b] mb-1 block">播放速度: {playSpeed} FPS</label>
            <input
              type="range"
              min={1}
              max={30}
              step={1}
              value={playSpeed}
              onChange={(e) => setPlaySpeed(Number(e.target.value))}
              className="w-full h-1 bg-[#334155] rounded-full appearance-none cursor-pointer
                [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-2.5 [&::-webkit-slider-thumb]:h-2.5
                [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-[#00e5a0]"
            />
          </div>
        </div>
      )}

      <div className="pt-2 border-t border-[#334155] flex flex-col gap-2">
        <button
          onClick={runScan}
          disabled={isScanning || isComputing}
          className={`w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-sm font-semibold transition-all ${
            isScanning || isComputing
              ? 'bg-[#1e293b] text-[#64748b] cursor-not-allowed'
              : 'bg-[#00e5a0] text-[#0a1628] hover:bg-[#00ffb3] hover:shadow-[0_0_15px_rgba(0,229,160,0.4)] active:scale-95'
          }`}
        >
          {isScanning ? (
            <>
              <Zap className="w-4 h-4 animate-pulse" />
              扫描中... {totalFrames} 帧
            </>
          ) : (
            <>
              <Zap className="w-4 h-4" />
              开始动态扫描
            </>
          )}
        </button>

        <div className="flex gap-2">
          <button
            onClick={() => {
              setScanFrames([])
              setCurrentScanIndex(0)
              setResult(null)
            }}
            disabled={isScanning || isComputing || totalFrames === 0}
            className="flex-1 flex items-center justify-center gap-1 px-2 py-1.5 text-xs
              text-[#94a3b8] border border-[#334155] rounded-lg
              hover:bg-[#334155]/30 transition-colors
              disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            清除
          </button>
          <button
            onClick={async () => {
              const { exportToPNG } = await import('@/utils/exportPNG')
              const currentFrame = scanFrames[currentScanIndex]
              const result = currentFrame?.result || useSimulationStore.getState().result
              if (!result) return

              await exportToPNG({
                result,
                media: params.media,
                probe: params.probe,
                focus: currentFrame ? { focalDepth: scanParams.focalDepth, deflectionAngle: currentFrame.angle } : params.focus,
                colormap,
                currentAngle: currentFrame?.angle,
                aScanX,
              })
            }}
            disabled={!useSimulationStore.getState().result}
            className="flex-1 flex items-center justify-center gap-1 px-2 py-1.5 text-xs
              text-[#00e5a0] border border-[#00e5a0]/30 rounded-lg
              hover:bg-[#00e5a0]/10 transition-colors
              disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <Download className="w-3.5 h-3.5" />
            导出PNG
          </button>
        </div>
      </div>
    </div>
  )
}
