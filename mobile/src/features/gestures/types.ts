import type { MotionSample, Pose } from '@/features/motion/types';

// Elementary gestures only
export type GestureEvent =
  | { type: 'shake' }
  | { type: 'flipDown' }
  | { type: 'flipUp' }
  | { type: 'rollLeft' }
  | { type: 'rollRight' }
  | { type: 'swingLeft' }
  | { type: 'swingRight' };

export type GestureType = GestureEvent['type'];

export interface GestureRecognizer {
  update(s: MotionSample, pose: Pose): GestureEvent | null;
  isBusy(): boolean; // true when a gesture may be in progress
  reset(): void;
}
