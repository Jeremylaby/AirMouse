import type { Action, GestureActionConfig } from '@/features/actions/types';
import type { GestureEvent } from '@/features/gestures/types';
import type { SwipeEvent } from '@/features/touch/types';

export class GestureActionMapper {
  constructor(private readonly config: GestureActionConfig) {}

  // returns unsubscribe
  subscribe(listener: (action: Action) => void): () => void {
    throw new Error('Not implemented');
  }

  motionGesture(gesture: GestureEvent): void {
    throw new Error('Not implemented');
  }

  swipe(swipe: SwipeEvent): void {
    throw new Error('Not implemented');
  }

  // drops a sequence that is waiting for its next gesture
  reset(): void {
    throw new Error('Not implemented');
  }
}
