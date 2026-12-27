import type { GestureConfig } from '@/features/gestures/config';
import type { MotionSample } from '@/features/motion/types';
import { magnitude, rotationRate } from '@/features/motion/physics';

export class BusyTracker {
  private lastActiveT = -Infinity;
  private t = -Infinity;

  constructor(private readonly config: GestureConfig['busy']) {}

  update(s: MotionSample): void {
    this.t = s.t;
    if (
      magnitude(s.acc) > this.config.accel ||
      magnitude(rotationRate(s)) > this.config.rotationRate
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
