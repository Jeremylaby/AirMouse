import {
  feed,
  pointing,
  SampleStream,
  X,
  Y,
  Z,
} from '@/features/gestures/__fixtures__/synthetic';
import { gestureConfig } from '@/features/gestures/config';
import { RollRecognizer } from '@/features/gestures/recognizers/roll';
import { rollRightSign } from '@/features/gestures/signs';

const roll = (overrides = {}) =>
  new RollRecognizer({ ...gestureConfig.roll, ...overrides });
const RIGHT = 90 * rollRightSign;

test('roll right and back (repeat): rollRight, rollLeft', () => {
  const s = new SampleStream('faceUp')
    .rest(300)
    .rotate(Y, RIGHT, 300)
    .rest(500)
    .rotate(Y, -RIGHT, 300)
    .rest(300)
    .build();
  expect(feed(roll(), s)).toEqual(['rollRight', 'rollLeft']);
});

test('one long rotation gives one event', () => {
  const s = new SampleStream('faceUp').rotate(Y, -180, 400).rest(300).build();
  expect(feed(roll(), s)).toEqual(['rollLeft']);
});

test('slow or small rotation gives nothing', () => {
  const slow = new SampleStream('faceUp').rotate(Y, 90, 1500).build();
  expect(feed(roll(), slow)).toEqual([]);
  const small = new SampleStream('faceUp').rotate(Y, 45, 200).build();
  expect(feed(roll(), small)).toEqual([]);
});

test('rotation around other axes gives nothing', () => {
  const s = new SampleStream('faceUp')
    .rotate(X, 90, 300)
    .rotate(Z, 90, 300)
    .build();
  expect(feed(roll(), s)).toEqual([]);
});

test('once: return roll is swallowed, then rearmed', () => {
  const s = new SampleStream('faceUp')
    .rotate(Y, RIGHT, 300)
    .rest(500)
    .rotate(Y, -RIGHT, 300)
    .rest(500)
    .rotate(Y, -RIGHT, 300)
    .build();
  expect(feed(roll({ trigger: 'once' }), s)).toEqual(['rollRight', 'rollLeft']);
});

test('repeat: minIntervalMs drops quick repeats', () => {
  const s = new SampleStream('faceUp')
    .rotate(Y, RIGHT, 300)
    .rotate(Y, -RIGHT, 300)
    .build();
  expect(feed(roll({ minIntervalMs: 1000 }), s)).toEqual(['rollRight']);
});

test('pointing gives nothing', () => {
  expect(feed(roll(), pointing(4000))).toEqual([]);
});
