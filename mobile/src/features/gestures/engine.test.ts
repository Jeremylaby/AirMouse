import {
  pointingVariants,
  SampleStream,
  up,
  X,
  Y,
} from '@/features/gestures/__fixtures__/synthetic';
import { createGestureEngine } from '@/features/gestures/engine';
import { rollRightSign, swingLeftSign } from '@/features/gestures/signs';
import type { GestureType } from '@/features/gestures/types';
import type { MotionSample, Pose } from '@/features/motion/types';

function run(samples: MotionSample[]) {
  const engine = createGestureEngine();
  const events: GestureType[] = [];
  const busy: boolean[] = [];
  const poses = new Set<Pose>();
  for (const s of samples) {
    for (const e of engine.update(s)) events.push(e.type);
    busy.push(engine.isBusy());
    poses.add(engine.pose());
  }
  return { engine, events, busy, poses };
}

test.each(Object.entries(pointingVariants))('%s: no gestures', (_, make) => {
  const { events, poses } = run(make(8000));
  expect(events).toEqual([]);
  expect(poses.has('bottomDown')).toBe(false);
});

test('flip around the long axis: flipDown only, no roll', () => {
  const s = new SampleStream('faceUp')
    .rest(600)
    .rotate(Y, 180, 500)
    .rest(1500)
    .build();
  expect(run(s).events).toEqual(['flipDown']);
});

test('flip and back: flipDown, flipUp', () => {
  const s = new SampleStream('faceUp')
    .rest(600)
    .rotate(Y, 180, 500)
    .rest(1500)
    .rotate(Y, -180, 500)
    .rest(1500)
    .build();
  expect(run(s).events).toEqual(['flipDown', 'flipUp']);
});

test('plain roll to on-side still gives a roll', () => {
  const s = new SampleStream('faceUp')
    .rest(600)
    .rotate(Y, 90 * rollRightSign, 300)
    .rest(600)
    .build();
  const { engine, events } = run(s);
  expect(events).toEqual(['rollRight']);
  expect(engine.pose()).toBe('onSideRight');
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
