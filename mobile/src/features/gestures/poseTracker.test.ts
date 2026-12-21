import {
  poseGravity,
  SampleStream,
  X,
  scale,
} from '@/features/gestures/__fixtures__/synthetic';
import { gestureConfig } from '@/features/gestures/config';
import { PoseTracker } from '@/features/gestures/poseTracker';
import type { MotionSample, Pose } from '@/features/motion/types';

function poses(samples: MotionSample[]): Pose[] {
  const tracker = new PoseTracker(gestureConfig.pose);
  return samples.map((s) => tracker.update(s));
}
const last = (p: Pose[]) => p[p.length - 1];
const diagonal = scale({ x: 1, y: 1, z: 0 }, Math.SQRT1_2);

test.each([
  'faceUp',
  'faceDown',
  'onSideLeft',
  'onSideRight',
  'bottomDown',
  'topDown',
] as const)('%s after holdMs', (pose) => {
  const p = poses(new SampleStream(poseGravity(pose)).rest(300).build());
  expect(p[gestureConfig.pose.holdMs / 10 - 2]).toBe('between');
  expect(last(p)).toBe(pose);
});

test('hysteresis: stays in pose up to exitMaxDeg', () => {
  const s = new SampleStream('faceUp').rest(300).rotate(X, 55, 300);
  expect(last(poses(s.build()))).toBe('faceUp');
  s.rotate(X, 10, 100);
  expect(last(poses(s.build()))).toBe('between');
});

test('enters only within enterMaxDeg', () => {
  // 50° from faceUp toward a corner: no axis within 45°.
  const s = new SampleStream('faceUp').rotate(diagonal, 50, 100).rest(500);
  expect(last(poses(s.build()))).toBe('between');
});

test('bottomDown has a stricter enter threshold', () => {
  // Phone raised for pointing: 40° from upright is not bottomDown yet.
  const raised = new SampleStream('bottomDown').rotate(X, 40, 100).rest(500);
  expect(last(poses(raised.build()))).toBe('between');
  const upright = new SampleStream('bottomDown').rotate(X, 25, 100).rest(500);
  expect(last(poses(upright.build()))).toBe('bottomDown');
});
