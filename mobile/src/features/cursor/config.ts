export type CursorConfig = {
  sensitivity: number; // px per degree
  deadzone: number; // deg/s
  smoothing: number; // 0..1
  invertX: boolean;
  invertY: boolean;
  freezeWhenBusy: boolean;
  flickFilter: boolean;
  flickMinSpeed: number; // deg/s, peak speed of a flick
  flickMaxDeg: number; // deg, a longer move is normal pointing
  flickMaxMs: number; // ms, a longer move is normal pointing
  flickRestSpeed: number; // deg/s, below this the hand is still
  flickReturnRatio: number; // share of the flick angle swallowed on the way back
  flickReturnTimeFactor: number; // return swallowed for flick duration × this
  flickPauseMs: number; // ms still after a flick that ends the swallowing
};

export const cursorConfig: CursorConfig = {
  sensitivity: 20,
  deadzone: 3,
  smoothing: 0.5,
  invertX: false,
  invertY: false,
  // off until the engine busy thresholds are tuned, they trip on normal pointing
  freezeWhenBusy: false,
  flickFilter: true,
  flickMinSpeed: 150,
  flickMaxDeg: 15,
  flickMaxMs: 250,
  flickRestSpeed: 20,
  flickReturnRatio: 1.2,
  flickReturnTimeFactor: 5,
  flickPauseMs: 150,
};
