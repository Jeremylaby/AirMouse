import { SampleStream, X, Z } from '@/features/gestures/__fixtures__/synthetic';
import { BusyTracker } from '@/features/gestures/busy';
import { gestureConfig } from '@/features/gestures/config';

test('busy on hard motion, calm after calmMs', () => {
  const busy = new BusyTracker(gestureConfig.busy);
  const s = new SampleStream('faceUp')
    .rest(100)
    .rotate(Z, 90, 150) // peak ~940 deg/s
    .rest(100)
    .build();
  const states = s.map((x) => (busy.update(x), busy.isBusy()));
  expect(states.slice(0, 10).some(Boolean)).toBe(false);
  expect(states.slice(10, 25).some(Boolean)).toBe(true);
  expect(states[states.length - 1]).toBe(true);
  for (const x of new SampleStream('faceUp').rest(200).build())
    busy.update({ ...x, t: x.t + 1000 });
  expect(busy.isBusy()).toBe(false);
});

test('light linear motion is not busy', () => {
  const busy = new BusyTracker(gestureConfig.busy);
  for (const x of new SampleStream('faceUp').shake(X, 5, 2, 500).build())
    busy.update(x);
  expect(busy.isBusy()).toBe(false);
});
