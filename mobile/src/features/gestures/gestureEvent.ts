import type { GestureEvent } from '@/features/gestures/types';

export function gestureLabel(g: GestureEvent): string {
  return g.type === 'shake' ? g.type : `${g.type} ${g.direction}`;
}

export function isSameGesture(a: GestureEvent, b: GestureEvent): boolean {
  return gestureLabel(a) === gestureLabel(b);
}
