import { useSimulationStore } from '@/store/simulationStore'
import { Crosshair, AlertTriangle } from 'lucide-react'

export default function FocusPanel() {
  const { params, setFocus, validation } = useSimulationStore()
  const { focus } = params

  const focalError = validation.fieldErrors.focalDepth
  const angleError = validation.fieldErrors.deflectionAngle
  const hasError = focalError || angleError

  return (
    <div className={`bg-[#1e293b]/80 backdrop-blur-sm rounded-xl border p-4 space-y-4 transition-colors
      ${hasError ? 'border-red-500/40' : 'border-[#334155]'}`}>
      <div className="flex items-center gap-2 mb-1">
        <Crosshair className={`w-4 h-4 ${hasError ? 'text-red-400' : 'text-[#00e5a0]'}`} />
        <h3 className="text-sm font-semibold text-[#e2e8f0] tracking-wide uppercase">聚焦法则</h3>
        {hasError && <AlertTriangle className="w-3.5 h-3.5 text-red-400 ml-auto" />}
      </div>

      <div className="space-y-3">
        <div>
          <label className="text-xs text-[#94a3b8] mb-1 block">焦距 (mm)</label>
          <div className="flex items-center gap-2">
            <input
              type="range"
              min={1}
              max={500}
              step={1}
              value={focus.focalDepth}
              onChange={(e) => setFocus({ focalDepth: Number(e.target.value) })}
              className="flex-1 h-1.5 bg-[#334155] rounded-full appearance-none cursor-pointer
                [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3.5 [&::-webkit-slider-thumb]:h-3.5
                [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-[#00e5a0] [&::-webkit-slider-thumb]:shadow-[0_0_8px_rgba(0,229,160,0.5)]"
            />
            <span className={`text-sm font-mono w-14 text-right ${focalError ? 'text-red-400' : 'text-[#00e5a0]'}`}>
              {focus.focalDepth}
            </span>
          </div>
          {focalError && <p className="text-[9px] text-red-400 mt-0.5">{focalError}</p>}
        </div>

        <div>
          <label className="text-xs text-[#94a3b8] mb-1 block">偏转角度 (°)</label>
          <div className="flex items-center gap-2">
            <input
              type="range"
              min={-80}
              max={80}
              step={1}
              value={focus.deflectionAngle}
              onChange={(e) => setFocus({ deflectionAngle: Number(e.target.value) })}
              className="flex-1 h-1.5 bg-[#334155] rounded-full appearance-none cursor-pointer
                [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3.5 [&::-webkit-slider-thumb]:h-3.5
                [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-[#00e5a0] [&::-webkit-slider-thumb]:shadow-[0_0_8px_rgba(0,229,160,0.5)]"
            />
            <span className={`text-sm font-mono w-14 text-right ${angleError ? 'text-red-400' : 'text-[#00e5a0]'}`}>
              {focus.deflectionAngle}°
            </span>
          </div>
          {angleError && <p className="text-[9px] text-red-400 mt-0.5">{angleError}</p>}
        </div>
      </div>

      <div className="pt-2 border-t border-[#334155]">
        <p className="text-xs text-[#64748b] mb-1">聚焦模式</p>
        <p className="text-sm font-mono text-[#e2e8f0]">单焦点聚焦</p>
      </div>
    </div>
  )
}
