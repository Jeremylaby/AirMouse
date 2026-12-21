import type { GestureEvent } from '@/features/gestures/types';

export type GestureSequence = {
  name: string;
  gestures: (GestureEvent | null)[];
  withinMs?: number;
};
