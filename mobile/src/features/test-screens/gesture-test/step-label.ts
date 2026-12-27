import { gestureLabel } from '@/features/gestures/gesture-event';
import type { GestureEvent } from '@/features/gestures/types';

export function stepLabel(gesture: GestureEvent | null) {
  return gesture ? gestureLabel(gesture) : 'nothing';
}
