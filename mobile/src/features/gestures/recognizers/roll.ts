import type { GestureConfig } from '@/features/gestures/config';
import { RateIntegrator } from '@/features/gestures/integrator';
import { rollRightSign } from '@/features/gestures/signs';
import { TriggerGate } from '@/features/gestures/trigger';
import type {
  GestureEvent,
  GestureRecognizer,
} from '@/features/gestures/types';
import {
  rotationRate,
  type MotionSample,
  type Pose,
} from '@/features/motion/types';

type Pending = {
  dir: number;
  angle: number; // whole rotation so far, deg
  from: Pose; // pose before the rotation
  endT: number | null; // rotation stopped at
};

// Wrist roll: rotation around the phone long axis (Y). The rate is
// integrated (formula 5) over the last maxDurationMs; |angle| ≥ minAngleDeg
// starts a roll. The event is held until the rotation stops (rate below
// stopSpeed or reversed) and the pose settles (a pose, or settleMs).
// Dropped as a flip when the rotation goes past maxAngleDeg or ends on the
// opposite face (faceUp ↔ faceDown).
// 'once': after an event, the next roll the other way is the return to the
// start orientation; it is swallowed and rearms.
export class RollRecognizer implements GestureRecognizer {
  private readonly gate: TriggerGate;
  private readonly integrator: RateIntegrator;
  private steps: { t: number; d: number; pose: Pose }[] = [];
  private angle = 0; // window sum
  private pending: Pending | null = null;
  private rotDir = 0; // detected rotation still going, until it stops
  private lastDir = 0;

  constructor(
    private readonly config: GestureConfig['roll'],
    sensor: GestureConfig['sensor'],
  ) {
    this.gate = new TriggerGate(config.trigger, config.minIntervalMs);
    this.integrator = new RateIntegrator(sensor.maxGapMs);
  }

  update(s: MotionSample, pose: Pose): GestureEvent | null {
    const c = this.config;
    const w = rotationRate(s).y;
    const d = this.integrator.step(s.t, w);

    if (this.rotDir !== 0) {
      if (Math.sign(w) === this.rotDir && Math.abs(w) >= c.stopSpeed) {
        if (this.pending) {
          this.pending.angle += d;
          if (Math.abs(this.pending.angle) > c.maxAngleDeg) this.pending = null; // a flip
        }
        return null;
      }
      this.rotDir = 0;
      if (!this.pending) return null;
      this.pending.endT = s.t;
    }

    this.steps.push({ t: s.t, d, pose });
    this.angle += d;
    while (s.t - this.steps[0].t > c.maxDurationMs)
      this.angle -= this.steps.shift()!.d;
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
    this.integrator.reset();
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
