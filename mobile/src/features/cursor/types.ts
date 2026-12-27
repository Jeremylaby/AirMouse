// dx, dy: desktop px, x right, y down
export type Pixels = { x: number; y: number };

export type CursorCommand =
  { type: 'move'; dx: number; dy: number } | { type: 'center' };
