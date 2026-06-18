import { useSimulationStore } from '@/store/simulationStore'
import { Layers, Plus, Trash2, AlertTriangle } from 'lucide-react'
import { clampLayerValue } from '@/utils/validation'

const PRESETS: Record<string, { velocity: number; density: number }> = {
  '钢': { velocity: 5900, density: 7850 },
  '铝': { velocity: 6320, density: 2700 },
  '铜': { velocity: 4660, density: 8960 },
  '水': { velocity: 1480, density: 1000 },
  '空气': { velocity: 343, density: 1.29 },
  '钛': { velocity: 6100, density: 4500 },
  '有机玻璃': { velocity: 2730, density: 1180 },
}

export default function MediaPanel() {
  const { params, setMedia, validation } = useSimulationStore()
  const { media } = params

  const addLayer = () => {
    if (media.length >= 10) return
    setMedia([...media, { name: '钢', velocity: 5900, density: 7850, thickness: 20 }])
  }

  const removeLayer = (index: number) => {
    if (media.length <= 1) return
    setMedia(media.filter((_, i) => i !== index))
  }

  const updateLayer = (index: number, field: string, value: string | number) => {
    const updated = media.map((layer, i) => {
      if (i !== index) return layer
      if (field === 'name') {
        const preset = PRESETS[value as string]
        return {
          ...layer,
          name: value as string,
          ...(preset ? { velocity: preset.velocity, density: preset.density } : {}),
        }
      }
      const numValue = clampLayerValue(field, Number(value) || 0.1)
      return { ...layer, [field]: numValue }
    })
    setMedia(updated)
  }

  const getFieldError = (index: number, field: string): string | null => {
    const key = `layer_${index}_${field}`
    return validation.fieldErrors[key] || null
  }

  return (
    <div className="bg-[#1e293b]/80 backdrop-blur-sm rounded-xl border border-[#334155] p-4 space-y-3">
      <div className="flex items-center justify-between mb-1">
        <div className="flex items-center gap-2">
          <Layers className="w-4 h-4 text-[#00e5a0]" />
          <h3 className="text-sm font-semibold text-[#e2e8f0] tracking-wide uppercase">介质参数</h3>
        </div>
        <button
          onClick={addLayer}
          disabled={media.length >= 10}
          className="flex items-center gap-1 px-2 py-1 text-xs text-[#00e5a0] border border-[#00e5a0]/30 rounded-lg
            hover:bg-[#00e5a0]/10 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
        >
          <Plus className="w-3 h-3" />
          添加
        </button>
      </div>

      <div className="space-y-2 max-h-[280px] overflow-y-auto pr-1
        [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-track]:bg-transparent
        [&::-webkit-scrollbar-thumb]:bg-[#334155] [&::-webkit-scrollbar-thumb]:rounded-full">
        {media.map((layer, index) => {
          const velError = getFieldError(index, 'velocity')
          const denError = getFieldError(index, 'density')
          const thickError = getFieldError(index, 'thickness')
          const hasError = velError || denError || thickError

          return (
            <div key={index} className={`bg-[#0f172a]/60 rounded-lg p-3 border space-y-2 transition-colors
              ${hasError ? 'border-red-500/50' : 'border-[#334155]/50'}`}>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  {hasError && <AlertTriangle className="w-3 h-3 text-red-400" />}
                  <select
                    value={layer.name}
                    onChange={(e) => updateLayer(index, 'name', e.target.value)}
                    className="bg-[#1e293b] text-[#e2e8f0] text-xs px-2 py-1 rounded border border-[#334155]
                      focus:border-[#00e5a0] focus:outline-none"
                  >
                    {Object.keys(PRESETS).map((name) => (
                      <option key={name} value={name}>{name}</option>
                    ))}
                  </select>
                </div>
                {media.length > 1 && (
                  <button
                    onClick={() => removeLayer(index)}
                    className="p-1 text-[#64748b] hover:text-red-400 transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="text-[10px] text-[#64748b] block">声速 m/s</label>
                  <input
                    type="number"
                    value={layer.velocity}
                    onChange={(e) => updateLayer(index, 'velocity', e.target.value)}
                    step={1}
                    min={1}
                    max={20000}
                    className={`w-full bg-[#1e293b] text-[#e2e8f0] text-xs px-2 py-1 rounded border font-mono
                      focus:outline-none ${velError ? 'border-red-500/60' : 'border-[#334155] focus:border-[#00e5a0]'}`}
                  />
                  {velError && <p className="text-[9px] text-red-400 mt-0.5">{velError}</p>}
                </div>
                <div>
                  <label className="text-[10px] text-[#64748b] block">密度 kg/m³</label>
                  <input
                    type="number"
                    value={layer.density}
                    onChange={(e) => updateLayer(index, 'density', e.target.value)}
                    step={0.01}
                    min={0.01}
                    max={20000}
                    className={`w-full bg-[#1e293b] text-[#e2e8f0] text-xs px-2 py-1 rounded border font-mono
                      focus:outline-none ${denError ? 'border-red-500/60' : 'border-[#334155] focus:border-[#00e5a0]'}`}
                  />
                  {denError && <p className="text-[9px] text-red-400 mt-0.5">{denError}</p>}
                </div>
                <div>
                  <label className="text-[10px] text-[#64748b] block">厚度 mm</label>
                  <input
                    type="number"
                    value={layer.thickness}
                    onChange={(e) => updateLayer(index, 'thickness', e.target.value)}
                    step={0.1}
                    min={0.1}
                    max={10000}
                    className={`w-full bg-[#1e293b] text-[#e2e8f0] text-xs px-2 py-1 rounded border font-mono
                      focus:outline-none ${thickError ? 'border-red-500/60' : 'border-[#334155] focus:border-[#00e5a0]'}`}
                  />
                  {thickError && <p className="text-[9px] text-red-400 mt-0.5">{thickError}</p>}
                </div>
              </div>
            </div>
          )
        })}
      </div>

      <div className="pt-2 border-t border-[#334155]">
        <p className="text-xs text-[#64748b]">总厚度: <span className="font-mono text-[#e2e8f0]">{media.reduce((s, m) => s + m.thickness, 0).toFixed(1)} mm</span></p>
      </div>
    </div>
  )
}
