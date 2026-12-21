import type { GestureEvent } from '@/features/gestures/types';
import { isSameGesture } from '@/features/gestures/gestureEvent';
import type { Pose } from '@/features/motion/types';

export type PoseRule = {
  id: string;
  poses: Pose[];
  gestures: GestureEvent[];
};

export function matchPoseRules(
  rules: PoseRule[],
  pose: Pose,
  gesture: GestureEvent,
): PoseRule[] {
  return rules.filter(
    (r) =>
      r.poses.includes(pose) &&
      r.gestures.some((g) => isSameGesture(g, gesture)),
  );
}
