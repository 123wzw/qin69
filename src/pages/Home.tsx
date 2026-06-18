import { useSimulationStore } from '@/store/simulationStore'
import { useSimulation } from '@/hooks/useSimulation'
import ProbePanel from '@/components/ProbePanel'
import FocusPanel from '@/components/FocusPanel'
import MediaPanel from '@/components/MediaPanel'
import ScanPanel from '@/components/ScanPanel'
import HeatmapCanvas from '@/components/HeatmapCanvas'
import AScanCanvas from '@/components/AScanCanvas'
import ResultPanel from '@/components/ResultPanel'
import { Play, Loader2, AlertCircle, Activity } from 'lucide-react'

export default function Home() {
  const { isComputing, error, colormap, setColormap, validation, result, params, showAScan, setShowAScan, aScanX, setAScanX } = useSimulationStore()
  const { runSimulation } = useSimulation()

  const hasValidationErrors = !validation.valid
  const canCompute = !isComputing && !hasValidationErrors

  return (
    <div className="h-screen w-screen bg-[#0a1628] text-[#e2e8f0] overflow-hidden flex flex-col">
      <header className="flex items-center justify-between px-5 py-3 border-b border-[#1e293b] bg-[#0a1628]/90 backdrop-blur-sm shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#00e5a0] to-[#00b87a] flex items-center justify-center shadow-[0_0_12px_rgba(0,229,160,0.3)]">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#0a1628" strokeWidth="2.5" strokeLinecap="round">
              <path d="M2 12h4l3-9 4 18 3-9h6" />
            </svg>
          </div>
          <div>
            <h1 className="text-base font-semibold tracking-tight" style={{ fontFamily: 'JetBrains Mono, monospace' }}>
              Phased Array Simulator
            </h1>
            <p className="text-[10px] text-[#64748b] tracking-wider">超声相控阵声场仿真工具</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1 bg-[#1e293b] rounded-lg border border-[#334155] p-0.5">
            <button
              onClick={() => setShowAScan(!showAScan)}
              className={`px-2.5 py-1 text-[10px] rounded-md transition-all flex items-center gap-1 ${
                showAScan
                  ? 'bg-[#00e5a0]/15 text-[#00e5a0] border border-[#00e5a0]/30'
                  : 'text-[#64748b] hover:text-[#94a3b8] border border-transparent'
              }`}
            >
              <Activity className="w-3 h-3" />
              A扫
            </button>
            {(['viridis', 'hot', 'grayscale'] as const).map((cm) => (
              <button
                key={cm}
                onClick={() => setColormap(cm)}
                className={`px-2.5 py-1 text-[10px] rounded-md transition-all ${
                  colormap === cm
                    ? 'bg-[#00e5a0]/15 text-[#00e5a0] border border-[#00e5a0]/30'
                    : 'text-[#64748b] hover:text-[#94a3b8] border border-transparent'
                }`}
              >
                {cm === 'viridis' ? '彩色' : cm === 'hot' ? '热力' : '灰度'}
              </button>
            ))}
          </div>

          <button
            onClick={runSimulation}
            disabled={!canCompute}
            className={`flex items-center gap-2 px-5 py-2 rounded-lg text-sm font-semibold transition-all ${
              !canCompute
                ? 'bg-[#1e293b] text-[#64748b] cursor-not-allowed'
                : 'bg-[#00e5a0] text-[#0a1628] hover:bg-[#00ffb3] hover:shadow-[0_0_20px_rgba(0,229,160,0.4)] active:scale-95'
            }`}
          >
            {isComputing ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                计算中...
              </>
            ) : hasValidationErrors ? (
              <>
                <AlertCircle className="w-4 h-4" />
                参数有误
              </>
            ) : (
              <>
                <Play className="w-4 h-4" />
                开始仿真
              </>
            )}
          </button>
        </div>
      </header>

      {error && (
        <div className="mx-5 mt-2 flex items-start gap-2 bg-red-500/10 border border-red-500/30 rounded-lg px-4 py-2 text-sm text-red-400 max-h-24 overflow-y-auto
          whitespace-pre-line">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      <div className="flex-1 flex min-h-0 p-3 gap-3">
        <aside className="w-[260px] shrink-0 flex flex-col gap-3 overflow-y-auto
          [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-track]:bg-transparent
          [&::-webkit-scrollbar-thumb]:bg-[#334155] [&::-webkit-scrollbar-thumb]:rounded-full">
          <ProbePanel />
          <FocusPanel />
          <MediaPanel />
          <ScanPanel />
        </aside>

        <main className="flex-1 min-w-0 flex flex-col gap-3">
          <div className="flex-1 min-h-0 bg-[#0f172a] rounded-xl border border-[#334155] overflow-hidden">
            <HeatmapCanvas />
          </div>
          {showAScan && result && (
            <div className="h-[220px] shrink-0 bg-[#0f172a] rounded-xl border border-[#334155] overflow-hidden p-2">
              <div className="flex items-center justify-between px-2 py-1 mb-1">
                <p className="text-xs font-semibold text-[#e2e8f0] tracking-wide">A 扫描波形对比</p>
                <div className="flex items-center gap-2">
                  <label className="text-[10px] text-[#64748b]">X 位置:</label>
                  <input
                    type="number"
                    value={aScanX}
                    onChange={(e) => setAScanX(Number(e.target.value))}
                    step={0.5}
                    className="w-20 bg-[#1e293b] text-[#e2e8f0] text-xs px-2 py-1 rounded border border-[#334155]
                      focus:border-[#00e5a0] focus:outline-none font-mono"
                  />
                  <span className="text-[10px] text-[#64748b]">mm</span>
                </div>
              </div>
              <div className="h-[175px]">
                <AScanCanvas result={result} media={params.media} />
              </div>
            </div>
          )}
        </main>

        <aside className="w-[200px] shrink-0">
          <ResultPanel />
        </aside>
      </div>
    </div>
  )
}
