// Cursor thresholds and sensitivity. Start values, tune on devices.
export type CursorConfig = {
  sensitivity: number; // desktop px per degree of phone rotation
  deadzone: number; // deg/s, slower rotation is ignored (hand tremor)
  smoothing: number; // 0..1, 0 = none, closer to 1 = smoother but laggier
  invertX: boolean;
  invertY: boolean;
  freezeWhenBusy: boolean; // no movement while a gesture may be in progress
};

export const cursorConfig: CursorConfig = {
  sensitivity: 20,
  deadzone: 3,
  smoothing: 0.5,
  invertX: false,
  invertY: false,
  // Off until the gesture engine busy thresholds are tuned: today a fast
  // pointing flick or a slow turn on the side already counts as busy.
  freezeWhenBusy: false,
};

// Desktop screen simulated in test mode, px.
export const simScreen = { width: 1920, height: 1080 } as const;
