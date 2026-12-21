import type { GestureEvent } from '@/features/gestures/types';

export type GestureSequence = {
  name: string;
  gestures: (GestureEvent | null)[]; // performed in order; null = "nothing should be detected"
};
