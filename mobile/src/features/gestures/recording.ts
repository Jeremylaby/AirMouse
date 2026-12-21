import type { GestureConfig } from '@/features/gestures/config';
import type { GestureEvent } from '@/features/gestures/types';
import type { MotionSample } from '@/features/motion/types';

export type StepRecord = {
  index: number;
  expected: GestureEvent | null; // null = "nothing should be detected"
  received: { gesture: GestureEvent; t: number }[]; // all gestures detected in this step, also wrong ones
  passedAt: number | null; // t of the first correct gesture, null = not passed
  startT: number; // step start
  endT: number; // Next / Finish tap
};

export type TestRecording = {
  sequence: string; // sequence name
  platform: 'ios' | 'android';
  recordedAt: string; // ISO
  config: GestureConfig; // thresholds used in this recording
  steps: StepRecord[];
  samples: MotionSample[]; // whole run; step = t between startT and endT
};
