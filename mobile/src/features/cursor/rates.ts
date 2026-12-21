import { pitchUpSign, yawRightSign } from '@/features/cursor/signs';
import type { MotionSample } from '@/features/motion/types';
import {
  dot,
  gravity,
  magnitude,
  rotationRate,
} from '@/features/motion/physics';

// pitch fades out when the phone is rolled more than ~60°
const minHorizontal = 0.5;

// m/s², below this the vertical is unknown
const minGravity = 1;

// Axes come from gravity, not the phone frame, so they do not depend on the grip.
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
