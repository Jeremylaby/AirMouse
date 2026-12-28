import { stepLabel } from '@/features/test-screens/gesture-test/step-label';
import { gestureLabel, isSameGesture } from '@/features/gestures/gesture-event';
import type { GestureSequence } from '@/features/test-screens/gesture-test/sequences/types';
import type { GestureEvent } from '@/features/gestures/types';

type StepResult = {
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

export function sequenceSteps(sequence: GestureSequence) {
  return sequence.gestures.map(stepLabel).join(' → ');
}

export function gestureList(gs: GestureEvent[]) {
  return gs.map(gestureLabel).join(', ');
}

export type StepSummary = { status: 'ok' | 'warn' | 'error'; text: string };

function stepStatus(result: StepResult): StepSummary['status'] {
  if (!result.passed) return 'error';
  if (result.extra.length > 0) return 'warn';
  return 'ok';
}

function stepDetail(result: StepResult, status: StepSummary['status']) {
  if (status === 'warn')
    return ` with extra: ${gestureList(result.extra)} (fails replay)`;
  if (result.received.length > 0)
    return ` (got: ${gestureList(result.received)})`;
  return '';
}

export function stepSummary(result: StepResult, index: number): StepSummary {
  const status = stepStatus(result);
  const mark = result.passed ? '✓' : '✗';
  return {
    status,
    text: `${mark} ${index + 1}. ${stepLabel(result.expected)}${stepDetail(result, status)}`,
  };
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
