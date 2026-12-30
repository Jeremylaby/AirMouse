import type { GestureConfig } from '@/features/gestures/config';
import { poseAxes } from '@/features/gestures/signs';
import type { MotionSample } from '@/shared/motion/types';
import { gravity, magnitude, rotationRate } from '@/shared/motion/physics';

// 0 with the screen up, 180 with the screen down
function tiltDeg(s: MotionSample): number {
  const g = gravity(s);
  const { axis, sign } = poseAxes.faceUp;
  return (Math.acos((sign * g[axis]) / magnitude(g)) * 180) / Math.PI;
}

export class BusyTracker {
  private lastActiveT = -Infinity;
  private t = -Infinity;

  constructor(private readonly config: GestureConfig['busy']) {}

  update(s: MotionSample): void {
    this.t = s.t;
    if (
      magnitude(s.acc) > this.config.accel ||
      magnitude(rotationRate(s)) > this.config.rotationRate ||
      tiltDeg(s) > this.config.maxTiltDeg
    )
      this.lastActiveT = s.t;
  }

  isBusy(): boolean {
    return this.t - this.lastActiveT < this.config.calmMs;
  }

  reset(): void {
    this.lastActiveT = -Infinity;
    this.t = -Infinity;
  }
}
