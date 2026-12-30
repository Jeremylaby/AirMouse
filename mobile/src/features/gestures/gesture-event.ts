import type { GestureEvent } from '@/features/gestures/types';

export function gestureLabel(g: GestureEvent): string {
  return 'direction' in g ? `${g.type} ${g.direction}` : g.type;
}

export function isSameGesture(a: GestureEvent, b: GestureEvent): boolean {
  return gestureLabel(a) === gestureLabel(b);
}
