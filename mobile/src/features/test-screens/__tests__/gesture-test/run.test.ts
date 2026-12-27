import {
  applyGesture,
  completeStep,
  isRecognized,
  newRun,
} from '@/features/test-screens/gesture-test/run';
import type { GestureEvent } from '@/features/gestures/types';

const shake: GestureEvent = { type: 'shake' };
const rollLeft: GestureEvent = { type: 'roll', direction: 'left' };
const rollRight: GestureEvent = { type: 'roll', direction: 'right' };

test('expected gesture is recognized, earlier wrong ones count as extra', () => {
  const run = newRun({ name: 'Roll', gestures: [rollLeft] });
  const wrong = applyGesture(run, rollRight);
  expect(isRecognized(wrong)).toBe(false);
  expect(wrong.extra).toEqual([rollRight]);

  const right = applyGesture(wrong, rollLeft);
  expect(isRecognized(right)).toBe(true);
  expect(right.extra).toEqual([rollRight]);
});

test('pointing-only step passes with no gestures and is never auto-recognized', () => {
  const run = newRun({ name: 'Pointing', gestures: [null] });
  expect(completeStep(run).results[0].passed).toBe(true);

  const moved = applyGesture(run, shake);
  expect(isRecognized(moved)).toBe(false);
  expect(moved.extra).toEqual([shake]);
  expect(completeStep(moved).results[0].passed).toBe(false);
});

test('completing steps advances and finishes after the last one', () => {
  const run = newRun({ name: 'Two', gestures: [shake, rollLeft] });

  const second = completeStep(applyGesture(run, shake));
  expect(second).toMatchObject({
    stepIndex: 1,
    received: [],
    extra: [],
    passed: false,
    finished: false,
  });

  const done = completeStep(second);
  expect(done.finished).toBe(true);
  expect(done.results.map((r) => r.passed)).toEqual([true, false]);
});
