import {
  expectsNoGesture,
  type Run,
  type StepResult,
} from '@/features/test-screens/gesture-test/run';
import type { GestureSequence } from '@/features/test-screens/gesture-test/sequence-types';
import { gestureLabel } from '@/features/gestures/gesture-event';
import type { GestureEvent } from '@/features/gestures/types';

export type Status = 'ok' | 'warn' | 'error';

export type StatusLine = { status: Status; text: string };

export function stepLabel(gesture: GestureEvent | null) {
  return gesture ? gestureLabel(gesture) : 'nothing';
}

export function sequenceSteps(sequence: GestureSequence) {
  return sequence.gestures.map(stepLabel).join(' → ');
}

function gestureList(gs: GestureEvent[]) {
  return gs.map(gestureLabel).join(', ');
}

function stepStatus(result: StepResult): Status {
  if (!result.passed) return 'error';
  if (result.extra.length > 0) return 'warn';
  return 'ok';
}

function stepDetail(result: StepResult, status: Status) {
  if (status === 'warn')
    return ` with extra: ${gestureList(result.extra)} (fails replay)`;
  if (result.received.length > 0)
    return ` (got: ${gestureList(result.received)})`;
  return '';
}

export function stepSummary(result: StepResult, index: number): StatusLine {
  const status = stepStatus(result);
  const mark = result.passed ? '✓' : '✗';
  return {
    status,
    text: `${mark} ${index + 1}. ${stepLabel(result.expected)}${stepDetail(result, status)}`,
  };
}

export function extraSummary(run: Run): StatusLine {
  const kind = expectsNoGesture(run) ? 'Unexpected' : 'Wrong';
  return {
    status: run.passed ? 'warn' : 'error',
    text: `${kind}: ${gestureList(run.extra)}`,
  };
}
