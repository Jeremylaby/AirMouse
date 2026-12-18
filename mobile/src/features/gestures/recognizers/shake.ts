import type { GestureConfig } from '@/features/gestures/config';
import { TriggerGate } from '@/features/gestures/trigger';
import type {
  GestureEvent,
  GestureRecognizer,
} from '@/features/gestures/types';
import {
  dot,
  length,
  type MotionSample,
  type Vec3,
} from '@/features/motion/types';

// Shake (formula 6): count peaks of linear acceleration above peakAccel
// whose direction (projected on the first peak) flips. minPeaks within
// windowMs → shake. Any direction, any pose.
// After a shake nothing is counted for cooldownMs. 'once': rearm only after
// cooldownMs without any sample above peakAccel.
export class ShakeRecognizer implements GestureRecognizer {
  private readonly gate: TriggerGate;
  private peaks: number[] = []; // t of counted peaks
  private dir: Vec3 | null = null; // first peak direction
  private lastSign = 0;
  private lastAboveT = -Infinity;

  constructor(private readonly config: GestureConfig['shake']) {
    this.gate = new TriggerGate(config.trigger, config.cooldownMs);
  }

  update(s: MotionSample): GestureEvent | null {
    const { peakAccel, windowMs, minPeaks, cooldownMs } = this.config;
    const mag = length(s.acc);
    const above = mag > peakAccel;

    if (!this.gate.isArmed() && s.t - this.lastAboveT >= cooldownMs)
      this.gate.rearm();
    if (above) this.lastAboveT = s.t;
    if (!this.gate.ready(s.t)) return null;

    this.peaks = this.peaks.filter((p) => s.t - p <= windowMs);
    if (this.peaks.length === 0) this.dir = null;
    if (!above) return null;

    if (this.dir === null) {
      this.dir = { x: s.acc.x / mag, y: s.acc.y / mag, z: s.acc.z / mag };
      this.lastSign = 1;
      this.peaks.push(s.t);
    } else {
      const sign = Math.sign(dot(s.acc, this.dir));
      if (sign === 0 || sign === this.lastSign) return null;
      this.lastSign = sign;
      this.peaks.push(s.t);
    }

    if (this.peaks.length < minPeaks) return null;
    this.peaks = [];
    this.dir = null;
    return this.gate.fire(s.t) ? { type: 'shake' } : null;
  }

  isBusy(): boolean {
    return this.peaks.length > 0;
  }

  reset(): void {
    this.gate.reset();
    this.peaks = [];
    this.dir = null;
    this.lastAboveT = -Infinity;
  }
}
