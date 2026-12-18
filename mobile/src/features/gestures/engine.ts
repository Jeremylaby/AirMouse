import { BusyTracker } from '@/features/gestures/busy';
import { gestureConfig, type GestureConfig } from '@/features/gestures/config';
import { PoseTracker } from '@/features/gestures/poseTracker';
import { FlipRecognizer } from '@/features/gestures/recognizers/flip';
import { RollRecognizer } from '@/features/gestures/recognizers/roll';
import { ShakeRecognizer } from '@/features/gestures/recognizers/shake';
import { SwingRecognizer } from '@/features/gestures/recognizers/swing';
import type {
  GestureEvent,
  GestureRecognizer,
} from '@/features/gestures/types';
import type { MotionSample, Pose } from '@/features/motion/types';

// Runs PoseTracker and all recognizers on one sample stream.
// Also the cursor contract: pose() and isBusy().
export type GestureEngine = {
  update(s: MotionSample): GestureEvent[];
  pose(): Pose;
  isBusy(): boolean;
  reset(): void;
};

export function createGestureEngine(
  config: GestureConfig = gestureConfig,
): GestureEngine {
  const poseTracker = new PoseTracker(config.pose);
  const busy = new BusyTracker(config.busy);
  const recognizers: GestureRecognizer[] = [
    new ShakeRecognizer(config.shake),
    new FlipRecognizer(config.flip),
    new RollRecognizer(config.roll, config.sensor),
    new SwingRecognizer(config.swing, config.sensor),
  ];

  return {
    update(s) {
      const pose = poseTracker.update(s);
      busy.update(s);
      const events: GestureEvent[] = [];
      for (const r of recognizers) {
        const e = r.update(s, pose);
        if (e) events.push(e);
      }
      return events;
    },
    pose: () => poseTracker.pose(),
    isBusy: () => busy.isBusy() || recognizers.some((r) => r.isBusy()),
    reset() {
      poseTracker.reset();
      busy.reset();
      for (const r of recognizers) r.reset();
    },
  };
}
