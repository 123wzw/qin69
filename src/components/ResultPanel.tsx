import { useSimulationStore } from '@/store/simulationStore'
import { BarChart3, MapPin, Ruler } from 'lucide-react'

export default function ResultPanel() {
  const { result } = useSimulationStore()

  if (!result) {
    return (
      <div className="bg-[#1e293b]/80 backdrop-blur-sm rounded-xl border border-[#334155] p-4">
        <div className="flex items-center gap-2 mb-3">
          <BarChart3 className="w-4 h-4 text-[#00e5a0]" />
          <h3 className="text-sm font-semibold text-[#e2e8f0] tracking-wide uppercase">结果分析</h3>
        </div>
        <p className="text-xs text-[#64748b]">等待仿真结果...</p>
      </div>
    )
  }

  return (
    <div className="bg-[#1e293b]/80 backdrop-blur-sm rounded-xl border border-[#334155] p-4 space-y-4">
      <div className="flex items-center gap-2 mb-1">
        <BarChart3 className="w-4 h-4 text-[#00e5a0]" />
        <h3 className="text-sm font-semibold text-[#e2e8f0] tracking-wide uppercase">结果分析</h3>
      </div>

      <div className="space-y-3">
        <div className="bg-[#0f172a]/60 rounded-lg p-3 border border-[#334155]/50">
          <div className="flex items-center gap-1.5 mb-1">
            <MapPin className="w-3 h-3 text-[#00e5a0]" />
            <p className="text-[10px] text-[#64748b] uppercase">焦点位置</p>
          </div>
          <p className="text-sm font-mono text-[#e2e8f0]">
            X = {result.focalPoint.x.toFixed(1)} mm
          </p>
          <p className="text-sm font-mono text-[#e2e8f0]">
            Z = {result.focalPoint.z.toFixed(1)} mm
          </p>
        </div>

        <div className="bg-[#0f172a]/60 rounded-lg p-3 border border-[#334155]/50">
          <div className="flex items-center gap-1.5 mb-1">
            <BarChart3 className="w-3 h-3 text-[#00e5a0]" />
            <p className="text-[10px] text-[#64748b] uppercase">最大声压</p>
          </div>
          <p className="text-lg font-mono text-[#00e5a0] font-bold">
            {result.maxPressure.toFixed(2)}
          </p>
          <p className="text-[10px] text-[#64748b]">归一化参考值</p>
        </div>

        <div className="bg-[#0f172a]/60 rounded-lg p-3 border border-[#334155]/50">
          <div className="flex items-center gap-1.5 mb-1">
            <Ruler className="w-3 h-3 text-[#00e5a0]" />
            <p className="text-[10px] text-[#64748b] uppercase">-6dB 声束宽度</p>
          </div>
          <p className="text-lg font-mono text-[#00e5a0] font-bold">
            {result.beamWidth6dB.toFixed(2)} mm
          </p>
          <p className="text-[10px] text-[#64748b]">焦点处横向分辨率</p>
        </div>
      </div>

      <div className="pt-2 border-t border-[#334155]">
        <p className="text-[10px] text-[#64748b] mb-1">介质界面</p>
        {result.interfaces.length === 0 ? (
          <p className="text-xs text-[#64748b]">单层介质（无界面）</p>
        ) : (
          result.interfaces.map((z, i) => (
            <p key={i} className="text-xs font-mono text-[#e2e8f0]">
              界面 {i + 1}: Z = {z.toFixed(1)} mm
            </p>
          ))
        )}
      </div>
    </div>
  )
}
