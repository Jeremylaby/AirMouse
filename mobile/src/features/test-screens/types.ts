import type { DeviceMotionMeasurement } from 'expo-sensors';

import type { GestureEvent, Pose } from '@/features/gestures/types';
import type { MotionSample } from '@/shared/motion/types';

export type Preview = {
  pose: Pose;
  lastGesture: GestureEvent | null;
  sample: MotionSample | null;
  raw: DeviceMotionMeasurement | null;
  dtMs: number;
};
