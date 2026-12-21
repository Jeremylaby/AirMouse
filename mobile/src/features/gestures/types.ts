import type { MotionSample, Pose } from '@/features/motion/types';

// Elementary gestures only
export type GestureEvent =
  | { type: 'shake' }
  | { type: 'flip'; direction: 'down' | 'up' }
  | { type: 'roll'; direction: 'left' | 'right' }
  | { type: 'swing'; direction: 'left' | 'right' };

export type GestureType = GestureEvent['type'];

export function gestureLabel(g: GestureEvent): string {
  return g.type === 'shake' ? g.type : `${g.type} ${g.direction}`;
}

export function isSameGesture(a: GestureEvent, b: GestureEvent): boolean {
  return gestureLabel(a) === gestureLabel(b);
}

export interface GestureRecognizer {
  update(s: MotionSample, pose: Pose): GestureEvent | null;
  isBusy(): boolean; // true when a gesture may be in progress
  reset(): void;
}
