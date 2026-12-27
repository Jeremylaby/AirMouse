import { Platform } from 'react-native';

import { gestureConfig } from '@/features/gestures/config';
import type { StepRecord, TestRecording } from '@/features/gestures/recording';
import { isSameGesture } from '@/features/gestures/gesture-event';
import type { GestureEvent } from '@/features/gestures/types';
import type { MotionSample } from '@/features/motion/types';

const RAW = 'Raw';

export function createRecorder() {
  let active = false;
  let sequence = RAW;
  let samples: MotionSample[] = [];
  let steps: StepRecord[] = [];
  let stepStartT = 0;
  let stepEvents: { gesture: GestureEvent; t: number }[] = [];

  function beginSequence(name: string, t: number) {
    sequence = name;
    samples = [];
    steps = [];
    stepStartT = t;
    stepEvents = [];
  }

  return {
    isActive: () => active,

    start(name: string | null, t: number) {
      active = true;
      beginSequence(name ?? RAW, t);
    },

    stop(): TestRecording {
      active = false;
      return {
        sequence,
        platform: Platform.OS === 'ios' ? 'ios' : 'android',
        recordedAt: new Date().toISOString(),
        config: gestureConfig,
        steps,
        samples,
      };
    },

    beginSequence(name: string, t: number) {
      if (active) beginSequence(name, t);
    },

    endSequence() {
      if (!active) return;
      sequence = RAW;
      steps = [];
    },

    addSample(sample: MotionSample) {
      if (active) samples.push(sample);
    },

    addGesture(gesture: GestureEvent, t: number) {
      if (active) stepEvents.push({ gesture, t });
    },

    endStep(index: number, expected: GestureEvent | null, endT: number) {
      if (!active) return;
      const first = stepEvents.find(
        (e) => expected && isSameGesture(e.gesture, expected),
      );
      steps.push({
        index,
        expected,
        received: stepEvents,
        passedAt: first?.t ?? null,
        startT: stepStartT,
        endT,
      });
      stepStartT = endT;
      stepEvents = [];
    },
  };
}
