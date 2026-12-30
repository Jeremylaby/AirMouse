import { SequenceMatcher } from '@/features/actions/sequence-matcher';
import type { Action, GestureActionConfig } from '@/features/actions/types';
import type { GestureEvent } from '@/features/gestures/types';
import type { SwipeEvent } from '@/features/touch/types';

export class GestureActionMapper {
  private readonly listeners = new Set<(action: Action) => void>();
  private readonly motionMatcher: SequenceMatcher;

  constructor(private readonly config: GestureActionConfig) {
    this.motionMatcher = new SequenceMatcher(
      config.motion,
      config.sequenceTimeoutMs,
      (action) => this.emit(action),
    );
  }

  // returns unsubscribe
  subscribe(listener: (action: Action) => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  motionGesture(gesture: GestureEvent): void {
    this.motionMatcher.add(gesture);
  }

  swipe(swipe: SwipeEvent): void {
    const action = this.config.swipes[swipe.direction];
    if (action) this.emit(action);
  }

  // drops a sequence that is waiting for its next gesture
  reset(): void {
    this.motionMatcher.reset();
  }

  private emit(action: Action): void {
    for (const listener of this.listeners) listener(action);
  }
}
