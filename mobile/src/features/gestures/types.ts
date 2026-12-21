import type { MotionSample, Pose } from '@/features/motion/types';

export type GestureEvent =
  | { type: 'shake' }
  | { type: 'flip'; direction: 'down' | 'up' }
  | { type: 'roll'; direction: 'left' | 'right' }
  | { type: 'swing'; direction: 'left' | 'right' };

export type GestureType = GestureEvent['type'];

export interface GestureRecognizer {
  update(s: MotionSample, pose: Pose): GestureEvent | null;
  isBusy(): boolean;
  reset(): void;
}
