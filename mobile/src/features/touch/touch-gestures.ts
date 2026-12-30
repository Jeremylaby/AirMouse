import type { TouchConfig } from '@/features/touch/config';
import type { SwipeEvent, TouchPoint } from '@/features/touch/types';
import type { MouseCommand } from '@/shared/host/types';

type TouchOutputs = {
  onMouse: (command: MouseCommand) => void;
  onSwipe: (swipe: SwipeEvent) => void;
};

// Every method takes all fingers that are on the surface after the change.
export class TouchGestures {
  constructor(
    private readonly config: TouchConfig,
    private readonly outputs: TouchOutputs,
  ) {}

  fingerDown(touches: TouchPoint[]): void {
    throw new Error('Not implemented');
  }

  fingersMoved(touches: TouchPoint[]): void {
    throw new Error('Not implemented');
  }

  fingerUp(touches: TouchPoint[]): void {
    throw new Error('Not implemented');
  }

  // releases a held button, drops the rest
  cancel(): void {
    throw new Error('Not implemented');
  }

  // true from finger down until release or until it turns into a hold
  isCursorFrozen(): boolean {
    throw new Error('Not implemented');
  }
}
