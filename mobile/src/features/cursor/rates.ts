import { pitchUpSign, yawRightSign } from '@/features/cursor/signs';
import type { MotionSample } from '@/features/motion/types';
import {
  dot,
  gravity,
  magnitude,
  rotationRate,
} from '@/features/motion/physics';

// Below this length of the phone X axis projected on the horizontal plane
// (phone rolled more than 60°), pitch fades out instead of being scaled up.
const minHorizontal = 0.5;

// Below this |g| (m/s²) the vertical is unknown (free fall, bad sample).
const minGravity = 1;

// Cursor rates in deg/s: yaw > 0 is right, pitch > 0 is up.
//
// Both axes are taken in the world frame (from gravity), not the phone
// frame, so they do not depend on how the phone is held:
// - yaw = rotation around vertical (ω·ĝ, like swing). Turning left/right
//   moves the cursor the same way whether the phone is flat, upright or
//   tilted in between.
// - pitch = rotation around the horizontal axis across the phone (phone X
//   projected on the horizontal plane). It is orthogonal to vertical, so a
//   tilted or rolled grip does not leak yaw into pitch. With the phone on
//   its side X is near vertical and pitch is undefined, so it fades to 0.
//   Face down inverts pitch. That is fine: face down is part of the flip
//   calibration gesture, not a pointing grip.
// Returns null for an unusable sample (|g| too small or non-finite values).
export function cursorRates(
  s: MotionSample,
): { yaw: number; pitch: number } | null {
  const g = gravity(s);
  const gMag = magnitude(g);
  if (!(gMag >= minGravity)) return null; // also catches NaN
  const up = { x: g.x / gMag, y: g.y / gMag, z: g.z / gMag };
  const omega = rotationRate(s);

  // h = X - (X·up)·up with X = (1, 0, 0).
  const h = { x: 1 - up.x * up.x, y: -up.x * up.y, z: -up.x * up.z };
  const hLen = magnitude(h);
  const pitch = hLen > 0 ? dot(omega, h) / Math.max(hLen, minHorizontal) : 0;

  const yaw = yawRightSign * dot(omega, up);
  if (!Number.isFinite(yaw) || !Number.isFinite(pitch)) return null;
  return { yaw, pitch: pitchUpSign * pitch };
}
