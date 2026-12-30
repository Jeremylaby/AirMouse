import type { GestureEvent } from '@/features/gestures/types';

export function gestureLabel(g: GestureEvent): string {
  return 'direction' in g ? `${g.type} ${g.direction}` : g.type;
}

export function isSameGesture(a: GestureEvent, b: GestureEvent): boolean {
  return gestureLabel(a) === gestureLabel(b) && isSameSide(a, b);
}

function isSameSide(a: GestureEvent, b: GestureEvent): boolean {
  if (a.type !== 'swing' || b.type !== 'swing') return true;
  return !a.side || !b.side || a.side === b.side;
}
