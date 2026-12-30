import type { GestureResponderEvent } from 'react-native';

import type { TouchPoint } from '@/features/touch/types';

// Fingers still on the surface: on touch end and cancel Android leaves the
// lifted ones out of `touches`.
export function touchPoints(event: GestureResponderEvent): TouchPoint[] {
  return event.nativeEvent.touches.map((touch) => ({
    id: String(touch.identifier),
    x: touch.pageX,
    y: touch.pageY,
  }));
}
