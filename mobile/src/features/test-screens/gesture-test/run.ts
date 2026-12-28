import { isSameGesture } from '@/features/gestures/gesture-event';
import type { GestureSequence } from '@/features/test-screens/gesture-test/sequence-types';
import type { GestureEvent } from '@/features/gestures/types';

export type StepResult = {
  expected: GestureEvent | null;
  received: GestureEvent[];
  extra: GestureEvent[];
  passed: boolean;
};

export type Run = {
  sequence: GestureSequence;
  stepIndex: number;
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
  return run.sequence.gestures[run.stepIndex];
}

export function newRun(sequence: GestureSequence): Run {
  return {
    sequence,
    stepIndex: 0,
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

export function stepCount(run: Run) {
  return run.sequence.gestures.length;
}

export function stepNumber(run: Run) {
  return run.stepIndex + 1;
}

export function isLastStep(run: Run) {
  return run.stepIndex === stepCount(run) - 1;
}

export function expectsNoGesture(run: Run) {
  return expectedGesture(run) === null;
}

export function isRecognized(run: Run) {
  return !expectsNoGesture(run) && run.passed;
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
  if (isLastStep(run)) {
    return { ...run, passed, results, finished: true };
  }
  return {
    ...run,
    stepIndex: run.stepIndex + 1,
    received: [],
    extra: [],
    passed: false,
    results,
  };
}
