import type {
  ProbeParams,
  FocusParams,
  MediumLayer,
  GridParams,
} from "../../shared/types";

function validateParams(params: {
  probe: ProbeParams;
  focus: FocusParams;
  media: MediumLayer[];
  grid: GridParams;
}): string[] {
  const errors: string[] = [];
  const { probe, focus, media, grid } = params;

  if (!Number.isInteger(probe.elementCount) || probe.elementCount < 1 || probe.elementCount > 1024) {
    errors.push(`阵元数量必须在1-1024之间，当前: ${probe.elementCount}`);
  }
  if (probe.pitch <= 0 || probe.pitch > 50) {
    errors.push(`阵元间距必须在0-50mm之间，当前: ${probe.pitch}mm`);
  }
  if (probe.frequency <= 0 || probe.frequency > 100) {
    errors.push(`频率必须在0-100MHz之间，当前: ${probe.frequency}MHz`);
  }

  if (focus.focalDepth <= 0 || focus.focalDepth > 10000) {
    errors.push(`焦距必须在0-10000mm之间，当前: ${focus.focalDepth}mm`);
  }
  if (focus.deflectionAngle < -89 || focus.deflectionAngle > 89) {
    errors.push(`偏转角度必须在-89°到89°之间，当前: ${focus.deflectionAngle}°`);
  }

  if (!Array.isArray(media) || media.length === 0) {
    errors.push("必须至少定义1层介质");
  } else if (media.length > 10) {
    errors.push(`介质层数不能超过10层，当前: ${media.length}层`);
  } else {
    media.forEach((layer, idx) => {
      if (layer.velocity <= 0 || layer.velocity > 20000) {
        errors.push(`第${idx + 1}层[${layer.name}]声速必须在0-20000m/s之间，当前: ${layer.velocity}m/s`);
      }
      if (layer.density <= 0 || layer.density > 20000) {
        errors.push(`第${idx + 1}层[${layer.name}]密度必须在0-20000kg/m³之间，当前: ${layer.density}kg/m³`);
      }
      if (layer.thickness <= 0 || layer.thickness > 10000) {
        errors.push(`第${idx + 1}层[${layer.name}]厚度必须在0-10000mm之间，当前: ${layer.thickness}mm`);
      }
    });
  }

  if (grid.resolution <= 0 || grid.resolution > 100) {
    errors.push(`网格分辨率必须在0-100点/mm之间，当前: ${grid.resolution}点/mm`);
  }

  const totalThickness = media.reduce((sum, m) => sum + m.thickness, 0);
  if (grid.zRange[0] < 0 || grid.zRange[1] > totalThickness) {
    errors.push(`网格z轴范围必须在0-${totalThickness.toFixed(1)}mm之间，当前: [${grid.zRange[0]}, ${grid.zRange[1]}]`);
  }

  return errors;
}

interface PrecomputedMediaData {
  cumZ: Float64Array;
  rhoC: Float64Array;
  omegas: Float64Array;
  layerCount: number;
}

function precomputeMediaData(
  media: MediumLayer[],
  omega: number
): PrecomputedMediaData {
  const N = media.length;
  const cumZ = new Float64Array(N + 1);
  const rhoC = new Float64Array(N);
  const omegas = new Float64Array(N);

  for (let i = 0; i < N; i++) {
    cumZ[i + 1] = cumZ[i] + media[i].thickness;
    rhoC[i] = media[i].density * media[i].velocity;
    omegas[i] = omega / media[i].velocity;
  }

  return { cumZ, rhoC, omegas, layerCount: N };
}

function findLayerIndex(
  z_mm: number,
  cumZ: Float64Array,
  layerCount: number
): number {
  let lo = 0;
  let hi = layerCount - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (z_mm >= cumZ[mid]) {
      lo = mid;
    } else {
      hi = mid - 1;
    }
  }
  return lo;
}

function computeWavePathFast(
  dx_mm: number,
  z_mm: number,
  media: MediumLayer[],
  precomputed: PrecomputedMediaData
): { phase: number; ampFactor: number } {
  const { cumZ, rhoC, omegas, layerCount } = precomputed;

  const layerIdx = findLayerIndex(z_mm, cumZ, layerCount);
  const dzInLayer = z_mm - cumZ[layerIdx];

  const r_mm = Math.sqrt(dx_mm * dx_mm + z_mm * z_mm);
  let sinTheta = Math.min(0.999999, Math.abs(dx_mm) / Math.max(0.01, r_mm));

  let totalPhase = 0;
  let totalAmpFactor = 1;
  let currentSinTheta = sinTheta;

  for (let i = 0; i <= layerIdx; i++) {
    const dz = i < layerIdx ? media[i].thickness : dzInLayer;
    if (dz <= 0) continue;

    const cosTheta = Math.sqrt(1 - currentSinTheta * currentSinTheta);
    const pathLen = dz / Math.max(0.001, cosTheta);

    totalPhase += omegas[i] * pathLen * 1e-3;
    totalAmpFactor /= Math.sqrt(pathLen);

    if (i < layerIdx) {
      const cos1 = cosTheta;
      const nextSinTheta = Math.min(0.999999, currentSinTheta * media[i + 1].velocity / media[i].velocity);
      const cos2 = Math.sqrt(1 - nextSinTheta * nextSinTheta);

      const Z1 = rhoC[i] * cos1;
      const Z2 = rhoC[i + 1] * cos2;

      const T = Math.abs((2 * Z2) / (Z1 + Z2));
      totalAmpFactor *= T;

      currentSinTheta = nextSinTheta;
    }
  }

  return { phase: totalPhase, ampFactor: totalAmpFactor };
}

function computeDelayTimes(
  probe: ProbeParams,
  focus: FocusParams,
  firstMediumVelocity: number
): Float64Array {
  const N = probe.elementCount;
  const pitch_m = probe.pitch * 1e-3;
  const focalDepth_m = focus.focalDepth * 1e-3;
  const deflectionRad = (focus.deflectionAngle * Math.PI) / 180;

  const focalX = focalDepth_m * Math.sin(deflectionRad);
  const focalZ = focalDepth_m * Math.cos(deflectionRad);

  const delays = new Float64Array(N);
  let maxDelay = 0;

  for (let n = 0; n < N; n++) {
    const xn = (n - (N - 1) / 2) * pitch_m;
    const dx = focalX - xn;
    const dz = focalZ;
    delays[n] = Math.sqrt(dx * dx + dz * dz) / firstMediumVelocity;
    if (delays[n] > maxDelay) maxDelay = delays[n];
  }

  for (let n = 0; n < N; n++) {
    delays[n] = maxDelay - delays[n];
  }

  return delays;
}

function computeInterfaces(media: MediumLayer[]): Float64Array {
  const interfaces = new Float64Array(media.length - 1);
  let cumulativeZ = 0;
  for (let i = 0; i < media.length - 1; i++) {
    cumulativeZ += media[i].thickness;
    interfaces[i] = cumulativeZ;
  }
  return interfaces;
}

export function simulateAcousticField(params: {
  probe: ProbeParams;
  focus: FocusParams;
  media: MediumLayer[];
  grid: GridParams;
}) {
  const validationErrors = validateParams(params);
  if (validationErrors.length > 0) {
    throw new Error(`参数校验失败:\n${validationErrors.map((e, i) => `${i + 1}. ${e}`).join("\n")}`);
  }

  const { probe, focus, media, grid } = params;

  const firstVelocity = media[0].velocity;
  const frequency_Hz = probe.frequency * 1e6;
  const omega = 2 * Math.PI * frequency_Hz;

  const precomputed = precomputeMediaData(media, omega);
  const delays = computeDelayTimes(probe, focus, firstVelocity);
  const interfaces = computeInterfaces(media);

  const N = probe.elementCount;
  const elementPositions = new Float64Array(N);
  for (let n = 0; n < N; n++) {
    elementPositions[n] = (n - (N - 1) / 2) * probe.pitch;
  }

  const delayPhases = new Float64Array(N);
  for (let n = 0; n < N; n++) {
    delayPhases[n] = -omega * delays[n];
  }

  const xMin = grid.xRange[0];
  const xMax = grid.xRange[1];
  const zMin = grid.zRange[0];
  const zMax = grid.zRange[1];
  const res = grid.resolution;

  const nx = Math.max(2, Math.round((xMax - xMin) * res) + 1);
  const nz = Math.max(2, Math.round((zMax - zMin) * res) + 1);

  const gridX = new Float64Array(nx);
  const gridXStep = (xMax - xMin) / (nx - 1);
  for (let ix = 0; ix < nx; ix++) {
    gridX[ix] = xMin + ix * gridXStep;
  }

  const gridZ = new Float64Array(nz);
  const gridZStep = (zMax - zMin) / (nz - 1);
  for (let iz = 0; iz < nz; iz++) {
    gridZ[iz] = zMin + iz * gridZStep;
  }

  const pressure: number[][] = new Array(nz);
  for (let iz = 0; iz < nz; iz++) {
    pressure[iz] = new Array(nx);
  }

  let maxPressure = 0;
  let maxIz = 0;
  let maxIx = 0;

  for (let iz = 0; iz < nz; iz++) {
    const z_mm = gridZ[iz];

    for (let ix = 0; ix < nx; ix++) {
      const x_mm = gridX[ix];

      let totalRe = 0;
      let totalIm = 0;

      for (let n = 0; n < N; n++) {
        const dx_mm = x_mm - elementPositions[n];
        const r_mm = Math.sqrt(dx_mm * dx_mm + z_mm * z_mm);

        if (r_mm < 0.01) continue;

        const wavePath = computeWavePathFast(dx_mm, z_mm, media, precomputed);

        const cosAngle = z_mm / r_mm;
        const directivity = cosAngle > 0 ? cosAngle : 0;
        const obliquity = cosAngle;

        const amplitude = directivity * obliquity * wavePath.ampFactor;
        const phase = -wavePath.phase + delayPhases[n];

        totalRe += amplitude * Math.cos(phase);
        totalIm += amplitude * Math.sin(phase);
      }

      const amplitude = Math.sqrt(totalRe * totalRe + totalIm * totalIm);
      pressure[iz][ix] = amplitude;

      if (amplitude > maxPressure) {
        maxPressure = amplitude;
        maxIz = iz;
        maxIx = ix;
      }
    }
  }

  const focalPoint = {
    x: gridX[maxIx],
    z: gridZ[maxIz],
  };

  let beamWidth6dB = 0;
  const threshold6dB = maxPressure * 0.5012;
  const focusRow = pressure[maxIz];

  let leftIdx = maxIx;
  let rightIdx = maxIx;
  while (leftIdx > 0 && focusRow[leftIdx] > threshold6dB) leftIdx--;
  while (rightIdx < nx - 1 && focusRow[rightIdx] > threshold6dB) rightIdx++;

  if (rightIdx > leftIdx) {
    beamWidth6dB = gridX[rightIdx] - gridX[leftIdx];
  }

  const invMaxPressure = 1.0 / Math.max(1e-12, maxPressure);
  for (let iz = 0; iz < nz; iz++) {
    const row = pressure[iz];
    for (let ix = 0; ix < nx; ix++) {
      row[ix] *= invMaxPressure;
    }
  }

  return {
    pressure: pressure.map((row) => Array.from(row)),
    gridX: Array.from(gridX),
    gridZ: Array.from(gridZ),
    maxPressure,
    focalPoint,
    beamWidth6dB,
    interfaces: Array.from(interfaces),
    mediaInfo: media.map((m) => ({
      name: m.name,
      velocity: m.velocity,
      density: m.density,
    })),
  };
}
