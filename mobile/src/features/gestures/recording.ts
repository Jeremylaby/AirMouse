import type { GestureConfig } from '@/features/gestures/config';
import type { GestureEvent } from '@/features/gestures/types';
import type { MotionSample } from '@/features/motion/types';

export type StepRecord = {
  index: number;
  expected: GestureEvent | null;
  received: { gesture: GestureEvent; t: number }[];
  passedAt: number | null;
  startT: number;
  endT: number;
};

export type TestRecording = {
  sequence: string;
  platform: 'ios' | 'android';
  recordedAt: string;
  config: GestureConfig;
  steps: StepRecord[];
  samples: MotionSample[];
};
