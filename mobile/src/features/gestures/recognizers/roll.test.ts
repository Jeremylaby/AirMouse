import {
  feed,
  pointingVariants,
  SampleStream,
  scale,
  timings,
  toRotRate,
  X,
  Y,
  Z,
} from '@/features/gestures/__fixtures__/synthetic';
import { gestureConfig } from '@/features/gestures/config';
import { RollRecognizer } from '@/features/gestures/recognizers/roll';
import { rollRightSign } from '@/features/gestures/signs';
import type { MotionSample } from '@/features/motion/types';

const roll = (overrides = {}) =>
  new RollRecognizer(
    { ...gestureConfig.roll, ...overrides },
    gestureConfig.sensor,
  );
const RIGHT = 90 * rollRightSign;

describe.each(timings)('timing %o', (opts) => {
  const from = () => new SampleStream('faceUp', opts);

  test('roll right and back (repeat): rollRight, rollLeft', () => {
    const s = from()
      .rest(300)
      .rotate(Y, RIGHT, 300)
      .rest(500)
      .rotate(Y, -RIGHT, 300)
      .rest(500)
      .build();
    expect(feed(roll(), s)).toEqual(['rollRight', 'rollLeft']);
  });

  test('roll past maxAngleDeg is a flip, not a roll', () => {
    const s = from().rest(300).rotate(Y, -180, 500).rest(500).build();
    expect(feed(roll(), s)).toEqual([]);
  });

  test('slow or small rotation gives nothing', () => {
    expect(feed(roll(), from().rotate(Y, 90, 1500).build())).toEqual([]);
    expect(feed(roll(), from().rotate(Y, 45, 200).build())).toEqual([]);
  });

  test('rotation around other axes gives nothing', () => {
    const s = from().rotate(X, 90, 300).rotate(Z, 90, 300).build();
    expect(feed(roll(), s)).toEqual([]);
  });

  test('once: return roll is swallowed, then rearmed', () => {
    const s = from()
      .rest(300)
      .rotate(Y, RIGHT, 300)
      .rest(500)
      .rotate(Y, -RIGHT, 300)
      .rest(500)
      .rotate(Y, -RIGHT, 300)
      .rest(500)
      .build();
    expect(feed(roll({ trigger: 'once' }), s)).toEqual([
      'rollRight',
      'rollLeft',
    ]);
  });

  test('repeat: minIntervalMs drops quick repeats', () => {
    const s = from()
      .rest(300)
      .rotate(Y, RIGHT, 300)
      .rest(300)
      .rotate(Y, -RIGHT, 300)
      .rest(500)
      .build();
    expect(feed(roll({ minIntervalMs: 1500 }), s)).toEqual(['rollRight']);
  });
});

test('no integration across a sample gap', () => {
  const at = (t: number): MotionSample => ({
    t,
    acc: { x: 0, y: 0, z: 0 },
    accG: { x: 0, y: 0, z: 9.81 },
    rotRate: toRotRate(scale(Y, 40)),
  });
  expect(feed(roll(), [at(0), at(2000), at(2010), at(4000)])).toEqual([]);
});

test.each(Object.entries(pointingVariants))('%s gives nothing', (_, make) => {
  expect(feed(roll(), make(6000))).toEqual([]);
});
