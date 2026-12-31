import { BusyTracker } from '@/features/gestures/trackers/busy-tracker';
import { gestureConfig, type GestureConfig } from '@/features/gestures/config';
import { PoseTracker } from '@/features/gestures/trackers/pose-tracker';
import { BottomDownRecognizer } from '@/features/gestures/recognizers/bottom-down';
import { FlipRecognizer } from '@/features/gestures/recognizers/flip';
import { RollRecognizer } from '@/features/gestures/recognizers/roll';
import { ShakeRecognizer } from '@/features/gestures/recognizers/shake';
import { SwingRecognizer } from '@/features/gestures/recognizers/swing';
import type {
  GestureEvent,
  GestureRecognizer,
  Pose,
} from '@/features/gestures/types';
import { motionConfig, type MotionConfig } from '@/shared/motion/config';
import type { MotionSample } from '@/shared/motion/types';

export type GestureEngine = {
  update(s: MotionSample): GestureEvent[];
  pose(): Pose;
  isBusy(): boolean;
  reset(): void;
};

export function createGestureEngine(
  config: GestureConfig = gestureConfig,
  motion: MotionConfig = motionConfig,
): GestureEngine {
  const poseTracker = new PoseTracker(config.pose);
  const busy = new BusyTracker(config.busy);
  const recognizers: GestureRecognizer[] = [
    new ShakeRecognizer(config.shake),
    new FlipRecognizer(config.flip),
    new BottomDownRecognizer(config.bottomDown),
    new RollRecognizer(config.roll, motion),
    new SwingRecognizer(config.swing, motion),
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
