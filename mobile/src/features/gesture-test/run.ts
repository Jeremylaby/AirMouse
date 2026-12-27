import { isSameGesture } from '@/features/gestures/gesture-event';
import type { GestureSequence } from '@/features/gestures/sequences/types';
import type { GestureEvent } from '@/features/gestures/types';

type StepResult = {
  expected: GestureEvent | null;
  received: GestureEvent[];
  extra: GestureEvent[];
  passed: boolean;
};

export type Run = {
  sequence: GestureSequence;
  step: number;
  received: GestureEvent[];
  extra: GestureEvent[];
  passed: boolean;
  results: StepResult[];
  finished: boolean;
};

function isPassed(expected: GestureEvent | null, received: GestureEvent[]) {
  return expected === null
    ? received.length === 0
    : received.some((g) => isSameGesture(g, expected));
}

function extraGestures(
  expected: GestureEvent | null,
  received: GestureEvent[],
) {
  return received.filter((g) => !expected || !isSameGesture(g, expected));
}

export function expectedGesture(run: Run) {
  return run.sequence.gestures[run.step];
}

export function newRun(sequence: GestureSequence): Run {
  return {
    sequence,
    step: 0,
    received: [],
    extra: [],
    passed: false,
    results: [],
    finished: false,
  };
}

export function applyGesture(run: Run, gesture: GestureEvent): Run {
  const expected = expectedGesture(run);
  const received = [...run.received, gesture];
  return {
    ...run,
    received,
    extra: extraGestures(expected, received),
    passed: isPassed(expected, received),
  };
}

export function isRecognized(run: Run) {
  return expectedGesture(run) !== null && run.passed;
}

export function completeStep(run: Run): Run {
  const expected = expectedGesture(run);
  const passed = isPassed(expected, run.received);
  const results = [
    ...run.results,
    {
      expected,
      received: run.received,
      extra: extraGestures(expected, run.received),
      passed,
    },
  ];
  if (run.step + 1 >= run.sequence.gestures.length) {
    return { ...run, passed, results, finished: true };
  }
  return {
    ...run,
    step: run.step + 1,
    received: [],
    extra: [],
    passed: false,
    results,
  };
}
