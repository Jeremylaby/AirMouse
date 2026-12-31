import type { GestureEvent } from '@/features/gestures/types';
import type { SwipeDirection } from '@/features/touch/types';

// run in the app
export type AppAction = 'recenter';

// sent to the host as a shortcut
export type HostAction =
  | 'overview'
  | 'showDesktop'
  | 'nextDesktop'
  | 'previousDesktop'
  | 'switchApp'
  | 'back'
  | 'forward'
  | 'copy'
  | 'paste'
  | 'screenshot'
  | 'arrowLeft'
  | 'arrowRight';

export type Action = AppAction | HostAction;

export type MotionBinding = { sequence: GestureEvent[]; action: Action };

export type GestureActionConfig = {
  motion: MotionBinding[];
  swipes: Partial<Record<SwipeDirection, Action>>;
  sequenceTimeoutMs: number;
};
