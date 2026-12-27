// dx, dy: desktop px, x right, y down
export type CursorCommand =
  { type: 'move'; dx: number; dy: number } | { type: 'center' };
