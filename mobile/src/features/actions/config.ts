import type { GestureActionConfig } from '@/features/actions/types';
import type { GestureEvent } from '@/features/gestures/types';

const shake: GestureEvent = { type: 'shake' };
const flipUp: GestureEvent = { type: 'flip', direction: 'up' };
const bottomDown: GestureEvent = { type: 'bottomDown' };
const swingLeft: GestureEvent = { type: 'swing', direction: 'left' };
const swingRight: GestureEvent = { type: 'swing', direction: 'right' };

export const gestureActionConfig: GestureActionConfig = {
  motion: [
    // comes only after a flip down
    { sequence: [flipUp], action: 'recenter' },
    { sequence: [shake], action: 'switchApp' },
    { sequence: [bottomDown], action: 'screenshot' },
    // Only with the phone on its side, so after a roll. The roll itself has no action.
    { sequence: [swingLeft], action: 'nextDesktop' },
    { sequence: [swingRight], action: 'previousDesktop' },
  ],
  swipes: {
    up: 'paste',
    down: 'copy',
    left: 'back',
    right: 'forward',
  },
  sequenceTimeoutMs: 1000,
};
