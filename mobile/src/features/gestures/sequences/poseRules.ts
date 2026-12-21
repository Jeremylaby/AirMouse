import { isSameGesture, type GestureEvent } from '@/features/gestures/types';
import type { Pose } from '@/features/motion/types';

// Pose-dependent rule, e.g. "while onSideLeft, every swing triggers".
// The mapping layer assigns actions by id.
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
