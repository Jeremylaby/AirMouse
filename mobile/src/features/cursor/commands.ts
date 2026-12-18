// Commands for the desktop app. Sent later as JSON over UDP; the desktop only executes them.
// dx, dy: relative cursor movement in desktop pixels (x right, y down).
export type CursorCommand =
  { type: 'move'; dx: number; dy: number } | { type: 'center' }; // calibration: put the cursor in the middle of the screen
