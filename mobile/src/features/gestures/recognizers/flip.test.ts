import {
  feed,
  pointingVariants,
  SampleStream,
  Y,
} from '@/features/gestures/__fixtures__/synthetic';
import { gestureConfig } from '@/features/gestures/config';
import { PoseTracker } from '@/features/gestures/poseTracker';
import { FlipRecognizer } from '@/features/gestures/recognizers/flip';

const flip = (overrides = {}) =>
  new FlipRecognizer({ ...gestureConfig.flip, ...overrides });

test('busy only while a flip will follow', () => {
  const s = new SampleStream('faceUp')
    .rest(600) // startup on faceUp: nothing can follow
    .rotate(Y, 180, 500)
    .rest(1000)
    .build();
  const r = flip();
  const poses = new PoseTracker(gestureConfig.pose);
  const busy = s.map((x) => (r.update(x, poses.update(x)), r.isBusy()));
  expect(busy.slice(0, 60).some(Boolean)).toBe(false); // startup
  expect(busy.slice(60).some(Boolean)).toBe(true); // faceDown held
  expect(busy[busy.length - 1]).toBe(false); // flipDown emitted
});

test('flipDown once while held, flipUp once on return', () => {
  const s = new SampleStream('faceUp', { tremor: 0.3 })
    .rest(600)
    .rotate(Y, 180, 500)
    .rest(3000)
    .rotate(Y, -180, 500)
    .rest(1000)
    .build();
  expect(feed(flip(), s)).toEqual(['flipDown', 'flipUp']);
});

test('flipDown needs the hold time', () => {
  const s = new SampleStream('faceUp')
    .rest(600)
    .rotate(Y, 180, 300)
    .rest(300) // pose holdMs + less than holdDownMs
    .rotate(Y, -180, 300)
    .rest(1000)
    .build();
  expect(feed(flip(), s)).toEqual([]);
});

test('once: tilting while face down does not re-emit', () => {
  const s = new SampleStream('faceUp')
    .rest(600)
    .rotate(Y, 180, 500)
    .rest(1000)
    .rotate(Y, 80, 300) // to 'between' / on side
    .rest(500)
    .rotate(Y, -80, 300)
    .rest(1000)
    .build();
  expect(feed(flip(), s)).toEqual(['flipDown']);
});

test('repeat: re-entering faceDown from another pose emits again', () => {
  const s = new SampleStream('faceUp')
    .rest(600)
    .rotate(Y, 180, 500)
    .rest(1000)
    .rotate(Y, 90, 300) // on side
    .rest(500)
    .rotate(Y, -90, 300)
    .rest(1000)
    .build();
  expect(feed(flip({ trigger: 'repeat' }), s)).toEqual([
    'flipDown',
    'flipDown',
  ]);
});

test('starting face down: flipUp only', () => {
  const s = new SampleStream('faceDown')
    .rest(1000)
    .rotate(Y, 180, 500)
    .rest(1000)
    .build();
  expect(feed(flip(), s)).toEqual(['flipUp']);
});

test.each(Object.entries(pointingVariants))('%s gives nothing', (_, make) => {
  expect(feed(flip(), make(6000))).toEqual([]);
});
