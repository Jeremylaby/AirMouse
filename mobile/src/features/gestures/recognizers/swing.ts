import type { GestureConfig } from '@/features/gestures/config';
import { RateToAngle } from '@/shared/motion/rate-to-angle';
import { swingLeftSign } from '@/features/gestures/signs';
import { GestureGate } from '@/features/gestures/recognizers/gesture-gate';
import type {
  GestureEvent,
  GestureRecognizer,
  Pose,
} from '@/features/gestures/types';
import type { MotionConfig } from '@/shared/motion/config';
import type { MotionSample } from '@/shared/motion/types';
import { dot, gravity, magnitude, rotationRate } from '@/shared/motion/physics';

type State = 'center' | 'outLeft' | 'outRight';

// Events come only from center, so returning to center never emits the opposite swing.
export class SwingRecognizer implements GestureRecognizer {
  private readonly gate: GestureGate;
  private state: State = 'center';
  private angle = 0;
  private peakOut = 0;
  private readonly rateToAngle: RateToAngle;
  private calmSince: number | null = null;

  constructor(
    private readonly config: GestureConfig['swing'],
    motion: MotionConfig,
  ) {
    this.gate = new GestureGate(config.trigger, config.minIntervalMs);
    this.rateToAngle = new RateToAngle(motion.maxGapMs);
  }

  update(s: MotionSample, pose: Pose): GestureEvent | null {
    if (pose !== 'onSideLeft' && pose !== 'onSideRight') {
      this.recenter();
      this.rateToAngle.reset();
      return null;
    }
    const c = this.config;
    const g = gravity(s);
    const gMag = magnitude(g);
    const omega = rotationRate(s);
    const rate = gMag > 0 ? dot(omega, g) / gMag : 0;
    this.angle += this.rateToAngle.step(s.t, rate);

    if (magnitude(omega) >= c.recenterCalmSpeed) this.calmSince = null;
    else if (this.calmSince === null) this.calmSince = s.t;
    const calmMs = this.calmSince === null ? 0 : s.t - this.calmSince;

    if (this.state !== 'center') {
      if (Math.abs(this.angle) < c.centerDeg) this.state = 'center';
      else if (calmMs >= c.stuckRecenterMs) this.recenter();
      return null;
    }
    if (calmMs >= c.recenterCalmMs) {
      this.recenter();
      return null;
    }
    // reset on the way back, so a slow drift out and a fast snap back is not a swing
    if (Math.sign(rate) === Math.sign(this.angle))
      this.peakOut = Math.max(this.peakOut, Math.abs(rate));
    else this.peakOut = 0;
    if (Math.abs(this.angle) <= c.outDeg || this.peakOut <= c.minSpeed)
      return null;

    const left = Math.sign(this.angle) === swingLeftSign;
    this.state = left ? 'outLeft' : 'outRight';
    this.peakOut = 0;
    if (!this.gate.fire(s.t)) return null;
    return {
      type: 'swing',
      direction: left ? 'left' : 'right',
      side: pose === 'onSideLeft' ? 'left' : 'right',
    };
  }

  isBusy(): boolean {
    return (
      this.state !== 'center' || Math.abs(this.angle) > this.config.centerDeg
    );
  }

  reset(): void {
    this.gate.reset();
    this.recenter();
    this.rateToAngle.reset();
  }

  private recenter(): void {
    this.state = 'center';
    this.angle = 0;
    this.peakOut = 0;
    this.calmSince = null;
    this.gate.rearm();
  }
}
