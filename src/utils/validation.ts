import type { ProbeParams, FocusParams, MediumLayer, GridParams } from '../../shared/types'

export interface ValidationResult {
  valid: boolean
  errors: string[]
  fieldErrors: Record<string, string>
}

export function validateProbeParams(probe: ProbeParams): ValidationResult {
  const errors: string[] = []
  const fieldErrors: Record<string, string> = {}

  if (!Number.isInteger(probe.elementCount) || probe.elementCount < 1) {
    fieldErrors.elementCount = '阵元数量必须为正整数'
    errors.push(fieldErrors.elementCount)
  } else if (probe.elementCount > 1024) {
    fieldErrors.elementCount = '阵元数量不能超过1024'
    errors.push(fieldErrors.elementCount)
  }

  if (probe.pitch <= 0) {
    fieldErrors.pitch = '阵元间距必须大于0'
    errors.push(fieldErrors.pitch)
  } else if (probe.pitch > 50) {
    fieldErrors.pitch = '阵元间距不能超过50mm'
    errors.push(fieldErrors.pitch)
  }

  if (probe.frequency <= 0) {
    fieldErrors.frequency = '频率必须大于0'
    errors.push(fieldErrors.frequency)
  } else if (probe.frequency > 100) {
    fieldErrors.frequency = '频率不能超过100MHz'
    errors.push(fieldErrors.frequency)
  }

  return { valid: errors.length === 0, errors, fieldErrors }
}

export function validateFocusParams(focus: FocusParams): ValidationResult {
  const errors: string[] = []
  const fieldErrors: Record<string, string> = {}

  if (focus.focalDepth <= 0) {
    fieldErrors.focalDepth = '焦距必须大于0'
    errors.push(fieldErrors.focalDepth)
  } else if (focus.focalDepth > 10000) {
    fieldErrors.focalDepth = '焦距不能超过10000mm'
    errors.push(fieldErrors.focalDepth)
  }

  if (focus.deflectionAngle < -89 || focus.deflectionAngle > 89) {
    fieldErrors.deflectionAngle = '偏转角度必须在-89°到89°之间'
    errors.push(fieldErrors.deflectionAngle)
  }

  return { valid: errors.length === 0, errors, fieldErrors }
}

export function validateMediaParams(media: MediumLayer[]): ValidationResult {
  const errors: string[] = []
  const fieldErrors: Record<string, string> = {}

  if (!Array.isArray(media) || media.length === 0) {
    errors.push('必须至少定义1层介质')
    return { valid: false, errors, fieldErrors }
  }

  if (media.length > 10) {
    errors.push(`介质层数不能超过10层，当前: ${media.length}层`)
  }

  media.forEach((layer, idx) => {
    const prefix = `layer_${idx}_`

    if (layer.velocity <= 0) {
      fieldErrors[prefix + 'velocity'] = `第${idx + 1}层声速必须大于0`
      errors.push(fieldErrors[prefix + 'velocity'])
    } else if (layer.velocity > 20000) {
      fieldErrors[prefix + 'velocity'] = `第${idx + 1}层声速不能超过20000m/s`
      errors.push(fieldErrors[prefix + 'velocity'])
    }

    if (layer.density <= 0) {
      fieldErrors[prefix + 'density'] = `第${idx + 1}层密度必须大于0`
      errors.push(fieldErrors[prefix + 'density'])
    } else if (layer.density > 20000) {
      fieldErrors[prefix + 'density'] = `第${idx + 1}层密度不能超过20000kg/m³`
      errors.push(fieldErrors[prefix + 'density'])
    }

    if (layer.thickness <= 0) {
      fieldErrors[prefix + 'thickness'] = `第${idx + 1}层厚度必须大于0`
      errors.push(fieldErrors[prefix + 'thickness'])
    } else if (layer.thickness > 10000) {
      fieldErrors[prefix + 'thickness'] = `第${idx + 1}层厚度不能超过10000mm`
      errors.push(fieldErrors[prefix + 'thickness'])
    }
  })

  return { valid: errors.length === 0, errors, fieldErrors }
}

export function validateGridParams(grid: GridParams, media: MediumLayer[]): ValidationResult {
  const errors: string[] = []
  const fieldErrors: Record<string, string> = {}

  if (grid.resolution <= 0) {
    fieldErrors.resolution = '分辨率必须大于0'
    errors.push(fieldErrors.resolution)
  } else if (grid.resolution > 100) {
    fieldErrors.resolution = '分辨率不能超过100点/mm'
    errors.push(fieldErrors.resolution)
  }

  const totalThickness = media.reduce((sum, m) => sum + m.thickness, 0)
  if (grid.zRange[0] < 0) {
    fieldErrors.zRange = 'z轴起始位置不能小于0'
    errors.push(fieldErrors.zRange)
  }
  if (grid.zRange[1] > totalThickness) {
    fieldErrors.zRange = `z轴结束位置不能超过总厚度 ${totalThickness.toFixed(1)}mm`
    errors.push(fieldErrors.zRange)
  }

  return { valid: errors.length === 0, errors, fieldErrors }
}

export function validateAllParams(params: {
  probe: ProbeParams
  focus: FocusParams
  media: MediumLayer[]
  grid: GridParams
}): ValidationResult {
  const probeResult = validateProbeParams(params.probe)
  const focusResult = validateFocusParams(params.focus)
  const mediaResult = validateMediaParams(params.media)
  const gridResult = validateGridParams(params.grid, params.media)

  const allErrors = [
    ...probeResult.errors,
    ...focusResult.errors,
    ...mediaResult.errors,
    ...gridResult.errors,
  ]

  const allFieldErrors = {
    ...probeResult.fieldErrors,
    ...focusResult.fieldErrors,
    ...mediaResult.fieldErrors,
    ...gridResult.fieldErrors,
  }

  return {
    valid: allErrors.length === 0,
    errors: allErrors,
    fieldErrors: allFieldErrors,
  }
}

export function clampProbeParams(probe: ProbeParams): ProbeParams {
  return {
    elementCount: Math.max(1, Math.min(1024, Math.round(probe.elementCount))),
    pitch: Math.max(0.01, Math.min(50, probe.pitch)),
    frequency: Math.max(0.1, Math.min(100, probe.frequency)),
  }
}

export function clampFocusParams(focus: FocusParams): FocusParams {
  return {
    focalDepth: Math.max(1, Math.min(10000, focus.focalDepth)),
    deflectionAngle: Math.max(-89, Math.min(89, focus.deflectionAngle)),
  }
}

export function clampLayerValue(field: string, value: number): number {
  switch (field) {
    case 'velocity':
      return Math.max(1, Math.min(20000, value))
    case 'density':
      return Math.max(0.01, Math.min(20000, value))
    case 'thickness':
      return Math.max(0.1, Math.min(10000, value))
    default:
      return value
  }
}
