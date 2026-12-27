import { DeviceMotion, type DeviceMotionMeasurement } from 'expo-sensors';

import type { MotionSample } from '@/features/motion/types';

const zeroVector = { x: 0, y: 0, z: 0 };
const zeroRotation = { alpha: 0, beta: 0, gamma: 0 };

function toMotionSample(m: DeviceMotionMeasurement): MotionSample {
  const accG = m.accelerationIncludingGravity;
  const rot = m.rotationRate;
  return {
    // native timestamp is in seconds
    t: accG.timestamp * 1000,
    acc: m.acceleration
      ? { x: m.acceleration.x, y: m.acceleration.y, z: m.acceleration.z }
      : zeroVector,
    accG: { x: accG.x, y: accG.y, z: accG.z },
    rotRate: rot
      ? { alpha: rot.alpha, beta: rot.beta, gamma: rot.gamma }
      : zeroRotation,
  };
}

export function subscribeMotion(
  intervalMs: number,
  listener: (s: MotionSample, raw: DeviceMotionMeasurement) => void,
): () => void {
  DeviceMotion.setUpdateInterval(intervalMs);
  const sub = DeviceMotion.addListener((m) => listener(toMotionSample(m), m));
  return () => sub.remove();
}
