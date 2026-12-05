import {
  pointing,
  SampleStream,
  up,
  X,
} from '@/features/gestures/__fixtures__/synthetic';
import { createGestureEngine } from '@/features/gestures/engine';
import { swingLeftSign } from '@/features/gestures/signs';
import type { GestureType } from '@/features/gestures/types';
import type { MotionSample } from '@/features/motion/types';

function run(samples: MotionSample[]) {
  const engine = createGestureEngine();
  const events: GestureType[] = [];
  const busy: boolean[] = [];
  for (const s of samples) {
    for (const e of engine.update(s)) events.push(e.type);
    busy.push(engine.isBusy());
  }
  return { engine, events, busy };
}

test('pointing: no gestures', () => {
  expect(run(pointing(6000)).events).toEqual([]);
});

test('swing on side: one event, pose and busy', () => {
  const V = up('onSideRight');
  const s = new SampleStream('onSideRight')
    .rest(400)
    .rotate(V, 30 * swingLeftSign, 200)
    .rotate(V, -30 * swingLeftSign, 200)
    .rest(300)
    .build();
  const { engine, events, busy } = run(s);
  expect(events).toEqual(['swingLeft']);
  expect(engine.pose()).toBe('onSideRight');
  expect(busy.slice(0, 40).some(Boolean)).toBe(false);
  expect(busy.slice(40, 80).some(Boolean)).toBe(true);
  expect(engine.isBusy()).toBe(false);
});

test('shake: busy during, calm after', () => {
  const s = new SampleStream('faceUp')
    .rest(300)
    .shake(X, 20, 3, 800)
    .rest(300)
    .build();
  const { events, busy } = run(s);
  expect(events).toEqual(['shake']);
  expect(busy[50]).toBe(true);
  expect(busy[busy.length - 1]).toBe(false);
});

test('reset clears pose', () => {
  const { engine } = run(new SampleStream('faceUp').rest(300).build());
  expect(engine.pose()).toBe('faceUp');
  engine.reset();
  expect(engine.pose()).toBe('between');
});
