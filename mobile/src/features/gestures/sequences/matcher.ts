import type { GestureSequence } from '@/features/gestures/sequences/types';
import { isSameGesture, type GestureEvent } from '@/features/gestures/types';

// Detects sequences of elementary gestures. Returns the completed
// sequences; the mapping layer decides what they do (by name).
// A sequence matches when its gestures are the latest events in order and
// fit in withinMs (default: config.sequence.defaultWithinMs). Each event is
// used at most once per sequence, so "three swings" needs three new swings.
// Sequences with a null step are test-only and never match.
export class SequenceMatcher {
  private readonly sequences: GestureSequence[];
  private readonly maxLen: number;
  private history: { gesture: GestureEvent; t: number; n: number }[] = [];
  private count = 0;
  private usedUntil = new Map<GestureSequence, number>();

  constructor(
    sequences: GestureSequence[],
    private readonly defaultWithinMs: number,
  ) {
    this.sequences = sequences.filter((s) => !s.gestures.includes(null));
    this.maxLen = Math.max(0, ...this.sequences.map((s) => s.gestures.length));
  }

  push(gesture: GestureEvent, t: number): GestureSequence[] {
    this.history.push({ gesture, t, n: ++this.count });
    if (this.history.length > this.maxLen) this.history.shift();

    const matched: GestureSequence[] = [];
    for (const seq of this.sequences) {
      const len = seq.gestures.length;
      const tail = this.history.slice(-len);
      if (tail.length < len) continue;
      const differs = (e: (typeof tail)[number], i: number) => {
        const expected = seq.gestures[i];
        return !expected || !isSameGesture(e.gesture, expected);
      };
      if (tail.some(differs)) continue;
      if (t - tail[0].t > (seq.withinMs ?? this.defaultWithinMs)) continue;
      if (tail[0].n <= (this.usedUntil.get(seq) ?? 0)) continue;
      this.usedUntil.set(seq, this.count);
      matched.push(seq);
    }
    return matched;
  }

  reset(): void {
    this.history = [];
    this.usedUntil.clear();
  }
}
