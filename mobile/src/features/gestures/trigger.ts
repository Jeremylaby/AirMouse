import type { Trigger } from '@/features/gestures/config';

// Trigger mode shared by recognizers.
// - 'repeat': fire on every repetition, at least minIntervalMs apart.
// - 'once': fire, then stay disarmed until the recognizer calls rearm()
//   (its own "back to start" condition).
export class TriggerGate {
  private armed = true;
  private lastT = -Infinity;

  constructor(
    private readonly trigger: Trigger,
    private readonly minIntervalMs = 0,
  ) {}

  ready(t: number): boolean {
    return this.armed && t - this.lastT >= this.minIntervalMs;
  }

  // Returns true when the event may be emitted.
  fire(t: number): boolean {
    if (!this.ready(t)) return false;
    this.lastT = t;
    if (this.trigger === 'once') this.armed = false;
    return true;
  }

  isArmed(): boolean {
    return this.armed;
  }

  rearm(): void {
    this.armed = true;
  }

  reset(): void {
    this.armed = true;
    this.lastT = -Infinity;
  }
}
