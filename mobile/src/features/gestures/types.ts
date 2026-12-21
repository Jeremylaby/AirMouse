import type { MotionSample } from '@/features/motion/types';

export type Pose =
  | 'faceUp'
  | 'faceDown'
  | 'onSideLeft'
  | 'onSideRight'
  | 'bottomDown'
  | 'topDown'
  | 'between';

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
