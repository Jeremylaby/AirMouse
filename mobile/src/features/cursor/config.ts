export type CursorConfig = {
  sensitivity: number; // px per degree
  deadzone: number; // deg/s
  smoothing: number; // 0..1
  invertX: boolean;
  invertY: boolean;
  freezeWhenBusy: boolean;
};

export const cursorConfig: CursorConfig = {
  sensitivity: 20,
  deadzone: 3,
  smoothing: 0.5,
  invertX: false,
  invertY: false,
  // off until the engine busy thresholds are tuned, they trip on normal pointing
  freezeWhenBusy: false,
};
