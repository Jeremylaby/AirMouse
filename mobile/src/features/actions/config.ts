import type { GestureActionConfig } from '@/features/actions/types';
import type { GestureEvent } from '@/features/gestures/types';

const shake: GestureEvent = { type: 'shake' };
const flipUp: GestureEvent = { type: 'flip', direction: 'up' };
const bottomDown: GestureEvent = { type: 'bottomDown' };

function swing(
  direction: 'left' | 'right',
  options: { side: 'left' | 'right' },
): GestureEvent {
  return { type: 'swing', direction, ...options };
}

export const gestureActionConfig: GestureActionConfig = {
  motion: [
    // comes only after a flip down
    { sequence: [flipUp], action: 'recenter' },
    { sequence: [shake], action: 'switchApp' },
    { sequence: [bottomDown], action: 'screenshot' },
    // after a roll left, which has no action itself
    { sequence: [swing('left', { side: 'left' })], action: 'nextDesktop' },
    { sequence: [swing('right', { side: 'left' })], action: 'previousDesktop' },
    // after a roll right, e.g. to change slides
    { sequence: [swing('left', { side: 'right' })], action: 'arrowLeft' },
    { sequence: [swing('right', { side: 'right' })], action: 'arrowRight' },
  ],
  swipes: {
    up: 'paste',
    down: 'copy',
    left: 'back',
    right: 'forward',
  },
  sequenceTimeoutMs: 1000,
};
