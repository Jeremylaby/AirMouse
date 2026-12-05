import type { GestureConfig } from '@/features/gestures/config';
import { swingLeftSign } from '@/features/gestures/signs';
import { TriggerGate } from '@/features/gestures/trigger';
import type {
  GestureEvent,
  GestureRecognizer,
} from '@/features/gestures/types';
import {
  dot,
  gravity,
  length,
  rotationRate,
  type MotionSample,
  type Pose,
} from '@/features/motion/types';

type State = 'center' | 'outLeft' | 'outRight';

// Swing: rotation around vertical (formula 4) integrated from a center
// (formula 5). Only in onSideLeft / onSideRight; center = direction when
// the phone entered the pose.
// - center → |angle| > outDeg at speed > minSpeed: swing, state out.
// - out → no events; back to center when |angle| < centerDeg. So the hand
//   returning to center never emits the opposite swing.
// - Calm (|ω| < recenterCalmSpeed) for recenterCalmMs in center, or
//   stuckRecenterMs in out: current direction becomes the new center.
// 'once': after a swing, rearm only after a calm recenter.
export class SwingRecognizer implements GestureRecognizer {
  private readonly gate: TriggerGate;
  private state: State = 'center';
  private angle = 0; // deg from center
  private prev: { t: number; w: number } | null = null;
  private calmSince: number | null = null;

  constructor(private readonly config: GestureConfig['swing']) {
    this.gate = new TriggerGate(config.trigger, config.minIntervalMs);
  }

  update(s: MotionSample, pose: Pose): GestureEvent | null {
    if (pose !== 'onSideLeft' && pose !== 'onSideRight') {
      this.recenter();
      this.prev = null;
      return null;
    }
    const c = this.config;
    const g = gravity(s);
    const gMag = length(g);
    const omega = rotationRate(s);
    const w = gMag > 0 ? dot(omega, g) / gMag : 0;
    const prev = this.prev;
    this.prev = { t: s.t, w };
    if (prev === null) return null;

    this.angle += ((w + prev.w) / 2) * ((s.t - prev.t) / 1000);

    if (length(omega) >= c.recenterCalmSpeed) this.calmSince = null;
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
    // Must still move outward, not drift out slowly and snap back.
    if (
      Math.abs(this.angle) <= c.outDeg ||
      Math.abs(w) <= c.minSpeed ||
      Math.sign(w) !== Math.sign(this.angle)
    )
      return null;

    const left = Math.sign(this.angle) === swingLeftSign;
    this.state = left ? 'outLeft' : 'outRight';
    if (!this.gate.fire(s.t)) return null;
    return { type: left ? 'swingLeft' : 'swingRight' };
  }

  isBusy(): boolean {
    return (
      this.state !== 'center' || Math.abs(this.angle) > this.config.centerDeg
    );
  }

  reset(): void {
    this.gate.reset();
    this.recenter();
    this.prev = null;
  }

  private recenter(): void {
    this.state = 'center';
    this.angle = 0;
    this.calmSince = null;
    this.gate.rearm();
  }
}
