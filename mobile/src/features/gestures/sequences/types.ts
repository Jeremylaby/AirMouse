import type { GestureType } from '@/features/gestures/types';

export type GestureSequence = {
  name: string;
  gestures: (GestureType | null)[]; // performed in order; null = "nothing should be detected"
  withinMs?: number; // time limit in normal use; ignored in test mode
};
