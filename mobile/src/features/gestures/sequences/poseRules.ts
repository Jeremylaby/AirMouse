import type { GestureType } from '@/features/gestures/types';
import type { Pose } from '@/features/motion/types';

// Pose-dependent rule, e.g. "while onSideLeft, every swing triggers".
// The mapping layer assigns actions by id.
export type PoseRule = {
  id: string;
  poses: Pose[];
  gestures: GestureType[];
};

export function matchPoseRules(
  rules: PoseRule[],
  pose: Pose,
  type: GestureType,
): PoseRule[] {
  return rules.filter(
    (r) => r.poses.includes(pose) && r.gestures.includes(type),
  );
}
