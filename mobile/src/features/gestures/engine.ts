import { gestureConfig, type GestureConfig } from '@/features/gestures/config';
import type { GestureEvent } from '@/features/gestures/types';
import type { MotionSample, Pose } from '@/features/motion/types';

// Runs PoseTracker and all recognizers on one sample stream.
// Also the cursor contract: pose() and isBusy().
export type GestureEngine = {
  update(s: MotionSample): GestureEvent[];
  pose(): Pose;
  isBusy(): boolean;
  reset(): void;
};

// Stub: detects nothing. Replaced by the real pipeline.
export function createGestureEngine(
  config: GestureConfig = gestureConfig,
): GestureEngine {
  void config;
  return {
    update: () => [],
    pose: () => 'between',
    isBusy: () => false,
    reset: () => {},
  };
}
