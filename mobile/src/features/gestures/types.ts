import type { DeviceMotionMeasurement } from 'expo-sensors';

import type { MotionSample } from '@/shared/motion/types';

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
  | { type: 'bottomDown' }
  | { type: 'flip'; direction: 'down' | 'up' }
  | { type: 'roll'; direction: 'left' | 'right' }
  // side: which side the phone lies on, left out in an expected gesture means any
  | { type: 'swing'; direction: 'left' | 'right'; side?: 'left' | 'right' };

export type GestureType = GestureEvent['type'];

export interface GestureRecognizer {
  update(s: MotionSample, pose: Pose): GestureEvent | null;
  isBusy(): boolean;
  reset(): void;
}

export type Preview = {
  pose: Pose;
  lastGesture: GestureEvent | null;
  sample: MotionSample | null;
  raw: DeviceMotionMeasurement | null;
  dtMs: number;
};
