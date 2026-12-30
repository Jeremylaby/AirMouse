import type { GestureActionConfig } from '@/features/actions/types';
import type { GestureEvent } from '@/features/gestures/types';

const shake: GestureEvent = { type: 'shake' };
const flipUp: GestureEvent = { type: 'flip', direction: 'up' };
const rollLeft: GestureEvent = { type: 'roll', direction: 'left' };
const rollRight: GestureEvent = { type: 'roll', direction: 'right' };
const swingLeft: GestureEvent = { type: 'swing', direction: 'left' };
const swingRight: GestureEvent = { type: 'swing', direction: 'right' };

export const gestureActionConfig: GestureActionConfig = {
  motion: [
    // comes only after a flip down
    { sequence: [flipUp], action: 'recenter' },
    { sequence: [shake], action: 'switchApp' },
    // Rolling the phone back is a roll too, so a single roll cannot have its own action.
    { sequence: [rollLeft, rollRight], action: 'back' },
    { sequence: [rollRight, rollLeft], action: 'forward' },
    { sequence: [swingLeft], action: 'previousDesktop' },
    { sequence: [swingRight], action: 'nextDesktop' },
  ],
  swipes: {
    up: 'overview',
    down: 'showDesktop',
    left: 'nextDesktop',
    right: 'previousDesktop',
  },
  sequenceTimeoutMs: 1000,
};
