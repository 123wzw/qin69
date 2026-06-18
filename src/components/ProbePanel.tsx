import { useSimulationStore } from '@/store/simulationStore'
import { Activity, AlertTriangle } from 'lucide-react'

export default function ProbePanel() {
  const { params, setProbe, validation } = useSimulationStore()
  const { probe } = params

  const elError = validation.fieldErrors.elementCount
  const pitchError = validation.fieldErrors.pitch
  const freqError = validation.fieldErrors.frequency
  const hasError = elError || pitchError || freqError

  return (
    <div className={`bg-[#1e293b]/80 backdrop-blur-sm rounded-xl border p-4 space-y-4 transition-colors
      ${hasError ? 'border-red-500/40' : 'border-[#334155]'}`}>
      <div className="flex items-center gap-2 mb-1">
        <Activity className={`w-4 h-4 ${hasError ? 'text-red-400' : 'text-[#00e5a0]'}`} />
        <h3 className="text-sm font-semibold text-[#e2e8f0] tracking-wide uppercase">探头参数</h3>
        {hasError && <AlertTriangle className="w-3.5 h-3.5 text-red-400 ml-auto" />}
      </div>

      <div className="space-y-3">
        <div>
          <label className="text-xs text-[#94a3b8] mb-1 block">阵元数量</label>
          <div className="flex items-center gap-2">
            <input
              type="range"
              min={1}
              max={256}
              step={1}
              value={probe.elementCount}
              onChange={(e) => setProbe({ elementCount: Math.round(Number(e.target.value)) })}
              className="flex-1 h-1.5 bg-[#334155] rounded-full appearance-none cursor-pointer
                [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3.5 [&::-webkit-slider-thumb]:h-3.5
                [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-[#00e5a0] [&::-webkit-slider-thumb]:shadow-[0_0_8px_rgba(0,229,160,0.5)]"
            />
            <span className={`text-sm font-mono w-10 text-right ${elError ? 'text-red-400' : 'text-[#00e5a0]'}`}>
              {probe.elementCount}
            </span>
          </div>
          {elError && <p className="text-[9px] text-red-400 mt-0.5">{elError}</p>}
        </div>

        <div>
          <label className="text-xs text-[#94a3b8] mb-1 block">阵元间距 (mm)</label>
          <div className="flex items-center gap-2">
            <input
              type="range"
              min={0.1}
              max={5.0}
              step={0.05}
              value={probe.pitch}
              onChange={(e) => setProbe({ pitch: Number(e.target.value) })}
              className="flex-1 h-1.5 bg-[#334155] rounded-full appearance-none cursor-pointer
                [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3.5 [&::-webkit-slider-thumb]:h-3.5
                [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-[#00e5a0] [&::-webkit-slider-thumb]:shadow-[0_0_8px_rgba(0,229,160,0.5)]"
            />
            <span className={`text-sm font-mono w-14 text-right ${pitchError ? 'text-red-400' : 'text-[#00e5a0]'}`}>
              {probe.pitch.toFixed(2)}
            </span>
          </div>
          {pitchError && <p className="text-[9px] text-red-400 mt-0.5">{pitchError}</p>}
        </div>

        <div>
          <label className="text-xs text-[#94a3b8] mb-1 block">中心频率 (MHz)</label>
          <div className="flex items-center gap-2">
            <input
              type="range"
              min={0.5}
              max={30}
              step={0.5}
              value={probe.frequency}
              onChange={(e) => setProbe({ frequency: Number(e.target.value) })}
              className="flex-1 h-1.5 bg-[#334155] rounded-full appearance-none cursor-pointer
                [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3.5 [&::-webkit-slider-thumb]:h-3.5
                [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-[#00e5a0] [&::-webkit-slider-thumb]:shadow-[0_0_8px_rgba(0,229,160,0.5)]"
            />
            <span className={`text-sm font-mono w-14 text-right ${freqError ? 'text-red-400' : 'text-[#00e5a0]'}`}>
              {probe.frequency.toFixed(1)}
            </span>
          </div>
          {freqError && <p className="text-[9px] text-red-400 mt-0.5">{freqError}</p>}
        </div>
      </div>

      <div className="pt-2 border-t border-[#334155]">
        <p className="text-xs text-[#64748b] mb-1">阵列孔径</p>
        <p className="text-sm font-mono text-[#e2e8f0]">
          {((probe.elementCount - 1) * probe.pitch).toFixed(1)} mm
        </p>
      </div>
    </div>
  )
}
