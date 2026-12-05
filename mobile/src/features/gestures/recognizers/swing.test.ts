import {
  feed,
  pointing,
  SampleStream,
  up,
} from '@/features/gestures/__fixtures__/synthetic';
import { gestureConfig } from '@/features/gestures/config';
import { SwingRecognizer } from '@/features/gestures/recognizers/swing';
import { swingLeftSign } from '@/features/gestures/signs';

const swing = (overrides = {}) =>
  new SwingRecognizer({ ...gestureConfig.swing, ...overrides });
const V = up('onSideLeft'); // vertical axis, phone on its left edge
const LEFT = 30 * swingLeftSign;

const onSide = () => new SampleStream('onSideLeft', { tremor: 0.1 }).rest(400);

test('swing right out and back: no swingLeft on return', () => {
  const s = onSide()
    .rotate(V, -LEFT, 200)
    .rotate(V, LEFT, 200)
    .rest(300)
    .build();
  expect(feed(swing(), s)).toEqual(['swingRight']);
});

test('swing left out and back: no swingRight on return', () => {
  const s = onSide()
    .rotate(V, LEFT, 200)
    .rotate(V, -LEFT, 200)
    .rest(300)
    .build();
  expect(feed(swing(), s)).toEqual(['swingLeft']);
});

test('repeat: right, left, right', () => {
  const s = onSide()
    .rotate(V, -LEFT, 200)
    .rotate(V, LEFT, 200)
    .rest(100)
    .rotate(V, LEFT, 200)
    .rotate(V, -LEFT, 200)
    .rest(100)
    .rotate(V, -LEFT, 200)
    .rotate(V, LEFT, 200)
    .build();
  expect(feed(swing(), s)).toEqual(['swingRight', 'swingLeft', 'swingRight']);
});

test('slow deflection gives nothing', () => {
  const s = onSide()
    .rotate(V, LEFT * 2, 2000)
    .build();
  expect(feed(swing(), s)).toEqual([]);
});

test('stuck: stop after deflection, recenter, swing again', () => {
  const s = onSide()
    .rotate(V, -LEFT, 200)
    .rest(1600) // no return, stuck recenter
    .rotate(V, -LEFT, 200)
    .build();
  expect(feed(swing(), s)).toEqual(['swingRight', 'swingRight']);
});

test('drift while calm is recentered', () => {
  const s = new SampleStream('onSideLeft').rest(400);
  // 40° of slow drift in calm steps, then a 20° flick: not past outDeg
  // from the recentered direction.
  for (let i = 0; i < 4; i++) s.rotate(V, 10, 300).rest(600);
  s.rotate(V, LEFT * (20 / 30), 100);
  expect(feed(swing(), s.build())).toEqual([]);
});

test('only on side', () => {
  const s = new SampleStream('faceUp')
    .rest(400)
    .rotate(up('faceUp'), -LEFT, 200)
    .rotate(up('faceUp'), LEFT, 200)
    .build();
  expect(feed(swing(), s)).toEqual([]);
});

test('once: second swing only after a calm recenter', () => {
  const s = onSide()
    .rotate(V, -LEFT, 200)
    .rotate(V, LEFT, 200)
    .rotate(V, -LEFT, 200) // no calm in between: ignored
    .rotate(V, LEFT, 200)
    .rest(600)
    .rotate(V, -LEFT, 200)
    .build();
  expect(feed(swing({ trigger: 'once' }), s)).toEqual([
    'swingRight',
    'swingRight',
  ]);
});

test('pointing gives nothing', () => {
  expect(feed(swing(), pointing(4000))).toEqual([]);
});
