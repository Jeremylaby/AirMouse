import type { GestureConfig } from '@/features/gestures/config';
import { RateToAngle } from '@/features/gestures/recognizers/rate-to-angle';
import { rollRightSign } from '@/features/gestures/signs';
import { GestureGate } from '@/features/gestures/recognizers/gesture-gate';
import type {
  GestureEvent,
  GestureRecognizer,
  Pose,
} from '@/features/gestures/types';
import type { MotionConfig } from '@/features/motion/config';
import type { MotionSample } from '@/features/motion/types';
import { rotationRate } from '@/features/motion/physics';

type Pending = {
  dir: number;
  angle: number;
  from: Pose;
  endT: number | null;
};

export class RollRecognizer implements GestureRecognizer {
  private readonly gate: GestureGate;
  private readonly rateToAngle: RateToAngle;
  private steps: { t: number; angle: number; pose: Pose }[] = [];
  private angle = 0;
  private pending: Pending | null = null;
  private rotDir = 0;
  private lastDir = 0;

  constructor(
    private readonly config: GestureConfig['roll'],
    motion: MotionConfig,
  ) {
    this.gate = new GestureGate(config.trigger, config.minIntervalMs);
    this.rateToAngle = new RateToAngle(motion.maxGapMs);
  }

  update(s: MotionSample, pose: Pose): GestureEvent | null {
    const c = this.config;
    const rate = rotationRate(s).y;
    const delta = this.rateToAngle.step(s.t, rate);

    if (this.rotDir !== 0) {
      if (Math.sign(rate) === this.rotDir && Math.abs(rate) >= c.stopSpeed) {
        if (this.pending) {
          this.pending.angle += delta;
          if (Math.abs(this.pending.angle) > c.maxAngleDeg) this.pending = null; // a flip
        }
        return null;
      }
      this.rotDir = 0;
      if (!this.pending) return null;
      this.pending.endT = s.t;
    }

    this.steps.push({ t: s.t, angle: delta, pose });
    this.angle += delta;
    while (s.t - this.steps[0].t > c.maxDurationMs)
      this.angle -= this.steps.shift()!.angle;
    const started = Math.abs(this.angle) >= c.minAngleDeg;

    let event: GestureEvent | null = null;
    const p = this.pending;
    if (p && (started || pose !== 'between' || s.t - p.endT! >= c.settleMs)) {
      event = this.resolve(p, pose, s.t);
      this.pending = null;
    }
    if (started) {
      this.pending = {
        dir: Math.sign(this.angle),
        angle: this.angle,
        from: this.steps[0].pose,
        endT: null,
      };
      this.rotDir = this.pending.dir;
      this.clearWindow();
    }
    return event;
  }

  isBusy(): boolean {
    return this.pending !== null;
  }

  reset(): void {
    this.gate.reset();
    this.rateToAngle.reset();
    this.clearWindow();
    this.pending = null;
    this.rotDir = 0;
    this.lastDir = 0;
  }

  private resolve(p: Pending, pose: Pose, t: number): GestureEvent | null {
    if (
      (p.from === 'faceUp' && pose === 'faceDown') ||
      (p.from === 'faceDown' && pose === 'faceUp')
    )
      return null; // a flip
    if (!this.gate.isArmed()) {
      if (p.dir !== this.lastDir) this.gate.rearm();
      return null;
    }
    if (!this.gate.fire(t)) return null;
    this.lastDir = p.dir;
    return {
      type: 'roll',
      direction: p.dir === rollRightSign ? 'right' : 'left',
    };
  }

  private clearWindow(): void {
    this.steps = [];
    this.angle = 0;
  }
}
