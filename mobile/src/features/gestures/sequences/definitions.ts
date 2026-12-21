import type { GestureSequence } from '@/features/gestures/sequences/types';
import type { GestureEvent } from '@/features/gestures/types';

const shake: GestureEvent = { type: 'shake' };
const flipDown: GestureEvent = { type: 'flip', direction: 'down' };
const flipUp: GestureEvent = { type: 'flip', direction: 'up' };
const rollLeft: GestureEvent = { type: 'roll', direction: 'left' };
const rollRight: GestureEvent = { type: 'roll', direction: 'right' };
const swingLeft: GestureEvent = { type: 'swing', direction: 'left' };
const swingRight: GestureEvent = { type: 'swing', direction: 'right' };

// Single source of truth for SequenceMatcher and test mode.
// Names describe the motion, not the action.
export const gestureSequences: GestureSequence[] = [
  // Single gestures
  { name: 'Shake', gestures: [shake] },
  { name: 'Flip screen down', gestures: [flipDown] },
  { name: 'Flip screen up (start screen down)', gestures: [flipUp] },
  { name: 'Roll left', gestures: [rollLeft] },
  { name: 'Roll right', gestures: [rollRight] },
  { name: 'Swing left (hold phone on its side)', gestures: [swingLeft] },
  { name: 'Swing right (hold phone on its side)', gestures: [swingRight] },
  { name: 'Pointing only', gestures: [null] },

  // Sequences
  { name: 'Flip and back', gestures: [flipDown, flipUp] },
  {
    name: 'Roll left + swing right',
    gestures: [rollLeft, swingRight],
    withinMs: 1500,
  },
  {
    name: 'Three swings right',
    gestures: [swingRight, swingRight, swingRight],
  },
  {
    name: 'On side: right, left, right',
    gestures: [rollLeft, swingRight, swingLeft, swingRight],
  },
];
