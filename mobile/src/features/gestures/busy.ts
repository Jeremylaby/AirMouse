import type { GestureConfig } from '@/features/gestures/config';
import {
  length,
  rotationRate,
  type MotionSample,
} from '@/features/motion/types';

// Cursor contract: busy while the phone moves hard (|acc| > accel or
// |ω| > rotationRate), until calmMs of calm.
export class BusyTracker {
  private lastActiveT = -Infinity;
  private t = -Infinity;

  constructor(private readonly config: GestureConfig['busy']) {}

  update(s: MotionSample): void {
    this.t = s.t;
    if (
      length(s.acc) > this.config.accel ||
      length(rotationRate(s)) > this.config.rotationRate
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
