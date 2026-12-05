import type { GestureConfig } from '@/features/gestures/config';
import { rollRightSign } from '@/features/gestures/signs';
import { TriggerGate } from '@/features/gestures/trigger';
import type {
  GestureEvent,
  GestureRecognizer,
} from '@/features/gestures/types';
import { rotationRate, type MotionSample } from '@/features/motion/types';

// Wrist roll: rotation around the phone long axis (Y). The rate is
// integrated (formula 5) over the last maxDurationMs; |angle| ≥ minAngleDeg
// → rollLeft / rollRight. One continuous rotation gives one event: after an
// event, same-direction rotation is ignored until the rate changes sign.
// 'once': after an event, the next roll the other way is the return to the
// start orientation; it is swallowed and rearms.
export class RollRecognizer implements GestureRecognizer {
  private readonly gate: TriggerGate;
  private steps: { t: number; d: number }[] = []; // angle increments, deg
  private angle = 0;
  private prev: { t: number; w: number } | null = null;
  private lockSign = 0; // sign of the rotation that already emitted
  private lastDir = 0; // direction of the last emitted roll

  constructor(private readonly config: GestureConfig['roll']) {
    this.gate = new TriggerGate(config.trigger, config.minIntervalMs);
  }

  update(s: MotionSample): GestureEvent | null {
    const w = rotationRate(s).y;
    const prev = this.prev;
    this.prev = { t: s.t, w };
    if (prev === null) return null;

    if (this.lockSign !== 0) {
      if (Math.sign(w) === this.lockSign) return null;
      this.lockSign = 0;
    }

    const d = ((w + prev.w) / 2) * ((s.t - prev.t) / 1000);
    this.steps.push({ t: s.t, d });
    this.angle += d;
    while (
      this.steps.length > 0 &&
      s.t - this.steps[0].t > this.config.maxDurationMs
    )
      this.angle -= this.steps.shift()!.d;

    if (Math.abs(this.angle) < this.config.minAngleDeg) return null;
    const dir = Math.sign(this.angle);
    this.clearWindow();
    this.lockSign = dir;

    if (!this.gate.isArmed()) {
      if (dir !== this.lastDir) this.gate.rearm();
      return null;
    }
    if (!this.gate.fire(s.t)) return null;
    this.lastDir = dir;
    return { type: dir === rollRightSign ? 'rollRight' : 'rollLeft' };
  }

  // Roll does not move the cursor (it uses yaw and pitch), so the engine's
  // busy tracker is enough.
  isBusy(): boolean {
    return false;
  }

  reset(): void {
    this.gate.reset();
    this.clearWindow();
    this.prev = null;
    this.lockSign = 0;
    this.lastDir = 0;
  }

  private clearWindow(): void {
    this.steps = [];
    this.angle = 0;
  }
}
