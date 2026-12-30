import type { Action, MotionBinding } from '@/features/actions/types';
import { isSameGesture } from '@/features/gestures/gesture-event';
import type { GestureEvent } from '@/features/gestures/types';

function startsWith(sequence: GestureEvent[], start: GestureEvent[]): boolean {
  return (
    sequence.length >= start.length &&
    start.every((gesture, i) => isSameGesture(gesture, sequence[i]))
  );
}

// The longest match wins. Gestures after a match are matched again as a new
// sequence, so with A, ABC and B bound, "A B" fires A and then B.
export class SequenceMatcher {
  private waiting: GestureEvent[] = [];
  private timer: ReturnType<typeof setTimeout> | null = null;

  constructor(
    private readonly bindings: MotionBinding[],
    private readonly timeoutMs: number,
    private readonly onMatch: (action: Action) => void,
  ) {}

  add(gesture: GestureEvent): void {
    this.clearTimer();
    this.waiting.push(gesture);
    while (this.waiting.length > 0 && !this.canContinue()) this.fireLongest();
    if (this.waiting.length > 0) this.startTimer();
  }

  reset(): void {
    this.clearTimer();
    this.waiting = [];
  }

  private canContinue(): boolean {
    return this.bindings.some(
      ({ sequence }) =>
        sequence.length > this.waiting.length &&
        startsWith(sequence, this.waiting),
    );
  }

  private fireAll(): void {
    while (this.waiting.length > 0) this.fireLongest();
  }

  // drops the first gesture when nothing matches
  private fireLongest(): void {
    const match = this.findLongest();
    this.waiting = this.waiting.slice(match?.sequence.length ?? 1);
    if (match) this.onMatch(match.action);
  }

  private findLongest(): MotionBinding | null {
    for (let length = this.waiting.length; length > 0; length--) {
      const match = this.bindings.find(
        ({ sequence }) =>
          sequence.length === length && startsWith(this.waiting, sequence),
      );
      if (match) return match;
    }
    return null;
  }

  private startTimer(): void {
    this.clearTimer();
    this.timer = setTimeout(() => this.fireAll(), this.timeoutMs);
  }

  private clearTimer(): void {
    if (this.timer !== null) clearTimeout(this.timer);
    this.timer = null;
  }
}
