import type { MotionSample, Vec3 } from '@/features/motion/types';

// The OS gravity estimate is gyro-aided, so it stays stable during swings, unlike raw accG.
export function gravity(s: MotionSample): Vec3 {
  return {
    x: s.accG.x - s.acc.x,
    y: s.accG.y - s.acc.y,
    z: s.accG.z - s.acc.z,
  };
}

export function rotationRate(s: MotionSample): Vec3 {
  return { x: s.rotRate.alpha, y: s.rotRate.beta, z: s.rotRate.gamma };
}

export function magnitude(v: Vec3): number {
  return Math.sqrt(v.x * v.x + v.y * v.y + v.z * v.z);
}

export function dot(a: Vec3, b: Vec3): number {
  return a.x * b.x + a.y * b.y + a.z * b.z;
}
