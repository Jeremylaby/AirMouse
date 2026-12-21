import type { CursorCommand } from '@/features/cursor/commands';
import { cursorConfig, type CursorConfig } from '@/features/cursor/config';
import type { GestureEvent } from '@/features/gestures/types';
import type { MotionSample } from '@/features/motion/types';

// Turns the motion stream into cursor commands. Yaw -> dx, pitch -> dy.
// flipDown is the calibration gesture and gives { type: 'center' }.
export type CursorController = {
  update(
    s: MotionSample,
    gestures: GestureEvent[],
    busy: boolean,
  ): CursorCommand[];
  setConfig(config: CursorConfig): void;
  reset(): void;
};

// Stub: no movement, only calibration. Replaced by the real controller.
export function createCursorController(
  config: CursorConfig = cursorConfig,
): CursorController {
  void config;
  return {
    update: (_s, gestures) =>
      gestures.some((g) => g.type === 'flip' && g.direction === 'down')
        ? [{ type: 'center' }]
        : [],
    setConfig: () => {},
    reset: () => {},
  };
}
