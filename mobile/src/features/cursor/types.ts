export type Rates = { yaw: number; pitch: number }; // deg/s

export type Angles = { yaw: number; pitch: number }; // deg

export type Pixels = { x: number; y: number };

// dx, dy: desktop px, x right, y down
export type CursorCommand =
  { type: 'move'; dx: number; dy: number } | { type: 'center' };
