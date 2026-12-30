export type CursorConfig = {
  sensitivity: number; // px per degree
  deadzone: number; // deg/s
  smoothing: number; // 0..1
  invertX: boolean;
  invertY: boolean;
  freezeWhenBusy: boolean;
};

export const cursorConfig: CursorConfig = {
  sensitivity: 30,
  deadzone: 3,
  smoothing: 0.5,
  invertX: false,
  invertY: false,
  // very fast pointing also counts as busy, see gestureConfig.busy
  freezeWhenBusy: true,
};
