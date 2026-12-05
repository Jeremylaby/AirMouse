import {
  feed,
  pointingVariants,
  SampleStream,
  scale,
  X,
  Y,
  Z,
} from '@/features/gestures/__fixtures__/synthetic';
import { gestureConfig } from '@/features/gestures/config';
import { ShakeRecognizer } from '@/features/gestures/recognizers/shake';

const shake = (overrides = {}) =>
  new ShakeRecognizer({ ...gestureConfig.shake, ...overrides });

test('shake along X', () => {
  const s = new SampleStream('faceUp').rest(200).shake(X, 20, 3, 800).build();
  expect(feed(shake(), s)).toEqual(['shake']);
});

test('shake in a diagonal direction, phone on its side', () => {
  const diagonal = scale({ x: 1, y: 1, z: 1 }, 1 / Math.sqrt(3));
  const s = new SampleStream('onSideLeft')
    .rest(200)
    .shake(diagonal, 20, 3, 800)
    .build();
  expect(feed(shake(), s)).toEqual(['shake']);
});

test('too few peaks or too weak gives nothing', () => {
  const short = new SampleStream('faceUp').shake(Y, 20, 3, 300).build();
  expect(feed(shake(), short)).toEqual([]);
  const weak = new SampleStream('faceUp').shake(Y, 8, 3, 1000).build();
  expect(feed(shake(), weak)).toEqual([]);
});

test('one-way pushes without reversal are not a shake', () => {
  const s = new SampleStream('faceUp');
  for (let i = 0; i < 6; i++) s.shake(Z, 20, 5, 100).rest(100);
  expect(feed(shake(), s.build())).toEqual([]);
});

test('repeat: long shake fires again only after cooldown', () => {
  const s = new SampleStream('faceUp').shake(X, 20, 3, 2600).build();
  expect(feed(shake(), s)).toEqual(['shake', 'shake']);
});

test('once: long shake fires once, again after calm', () => {
  const s = new SampleStream('faceUp')
    .shake(X, 20, 3, 2600)
    .rest(1100)
    .shake(X, 20, 3, 800)
    .build();
  expect(feed(shake({ trigger: 'once' }), s)).toEqual(['shake', 'shake']);
});

test.each(Object.entries(pointingVariants))('%s gives nothing', (_, make) => {
  expect(feed(shake(), make(6000))).toEqual([]);
});
