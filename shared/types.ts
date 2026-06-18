export interface ProbeParams {
  elementCount: number;
  pitch: number;
  frequency: number;
}

export interface FocusParams {
  focalDepth: number;
  deflectionAngle: number;
}

export interface MediumLayer {
  name: string;
  velocity: number;
  density: number;
  thickness: number;
}

export interface GridParams {
  xRange: [number, number];
  zRange: [number, number];
  resolution: number;
}

export interface SimulateRequest {
  probe: ProbeParams;
  focus: FocusParams;
  media: MediumLayer[];
  grid: GridParams;
}

export interface SimulateResponse {
  pressure: number[][];
  gridX: number[];
  gridZ: number[];
  maxPressure: number;
  focalPoint: { x: number; z: number };
  beamWidth6dB: number;
  interfaces: number[];
}

export interface ScanParams {
  angleStart: number;
  angleEnd: number;
  angleStep: number;
  focalDepth: number;
}

export interface ScanFrame {
  angle: number;
  result: SimulateResponse;
}

export interface AScanData {
  time: number[];
  amplitude: number[];
  simulated: {
    time: number[];
    amplitude: number[];
  };
}
