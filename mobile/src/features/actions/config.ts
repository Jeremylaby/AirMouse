import type { GestureActionConfig } from '@/features/actions/types';

export const gestureActionConfig: GestureActionConfig = {
  motion: [
    { sequence: [{ type: 'flip', direction: 'up' }], action: 'recenter' },
    { sequence: [{ type: 'shake' }], action: 'switchApp' },
    { sequence: [{ type: 'roll', direction: 'left' }], action: 'back' },
    { sequence: [{ type: 'roll', direction: 'right' }], action: 'forward' },
  ],
  swipes: {
    up: 'overview',
    down: 'showDesktop',
    left: 'nextDesktop',
    right: 'previousDesktop',
  },
  sequenceTimeoutMs: 400,
};
