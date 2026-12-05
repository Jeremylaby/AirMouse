import {
  feed,
  pointingVariants,
  SampleStream,
  scale,
  timings,
  toRotRate,
  up,
  Y,
} from '@/features/gestures/__fixtures__/synthetic';
import { gestureConfig } from '@/features/gestures/config';
import { SwingRecognizer } from '@/features/gestures/recognizers/swing';
import { swingLeftSign } from '@/features/gestures/signs';
import type { MotionSample } from '@/features/motion/types';

const swing = (overrides = {}) =>
  new SwingRecognizer(
    { ...gestureConfig.swing, ...overrides },
    gestureConfig.sensor,
  );
const V = up('onSideLeft'); // vertical axis, phone on its left edge
const LEFT = 30 * swingLeftSign;

describe.each(timings)('timing %o', (opts) => {
  const onSide = () =>
    new SampleStream('onSideLeft', { tremor: 0.1, ...opts }).rest(400);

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
    const s = new SampleStream('onSideLeft', opts).rest(400);
    // 40° of slow drift in calm steps, then a 20° flick: not past outDeg
    // from the recentered direction.
    for (let i = 0; i < 4; i++) s.rotate(V, 10, 300).rest(600);
    s.rotate(V, LEFT * (20 / 30), 100);
    expect(feed(swing(), s.build())).toEqual([]);
  });

  test('center resets while entering on-side', () => {
    // Pose is still 'between' during the first holdMs: that 20° must not
    // add to the next 20°.
    const s = new SampleStream('onSideLeft', opts)
      .rotate(V, LEFT * (20 / 30), 150)
      .rest(100)
      .rotate(V, LEFT * (20 / 30), 150)
      .rest(300)
      .build();
    expect(feed(swing(), s)).toEqual([]);
  });

  test('center resets on entering on-side: yaw before is not carried', () => {
    const stream = new SampleStream('faceUp', opts)
      .rest(300)
      .rotate(up('faceUp'), LEFT * (20 / 30), 150)
      .rotate(Y, -90, 300) // roll onto the side
      .rest(300);
    const s = stream
      .rotate(stream.vertical(), LEFT * (20 / 30), 150)
      .rest(300)
      .build();
    expect(feed(swing(), s)).toEqual([]);
  });

  test('only on side', () => {
    const s = new SampleStream('faceUp', opts)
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
});

test('no integration across a sample gap', () => {
  const at = (t: number): MotionSample => ({
    t,
    acc: { x: 0, y: 0, z: 0 },
    accG: { x: 9.81 * V.x, y: 9.81 * V.y, z: 9.81 * V.z },
    rotRate: toRotRate(scale(V, 0)),
  });
  const samples = Array.from({ length: 30 }, (_, i) => at(i * 10));
  // 200 deg/s around vertical, but 2 s apart: no angle in between.
  const fast = (t: number): MotionSample => {
    const s = at(t);
    const w = 200 * swingLeftSign;
    return { ...s, rotRate: toRotRate(scale(V, w)) };
  };
  samples.push(fast(300), fast(2300), at(2310));
  expect(feed(swing(), samples)).toEqual([]);
});

test.each(Object.entries(pointingVariants))('%s gives nothing', (_, make) => {
  expect(feed(swing(), make(6000))).toEqual([]);
});
