import { isSameGesture } from '@/features/gestures/gesture-event';
import type { GestureEvent } from '@/features/gestures/types';

const swing = (side?: 'left' | 'right'): GestureEvent => ({
  type: 'swing',
  direction: 'left',
  side,
});

test('swings on different sides differ, no side matches any', () => {
  expect(isSameGesture(swing('left'), swing('left'))).toBe(true);
  expect(isSameGesture(swing('left'), swing('right'))).toBe(false);
  expect(isSameGesture(swing(), swing('right'))).toBe(true);
});
