import { BusyTracker } from '@/features/gestures/trackers/busy-tracker';
import type { MotionSample } from '@/shared/motion/types';

const config = { accel: 8, rotationRate: 300, maxTiltDeg: 75, calmMs: 150 };

function tilted(t: number, deg: number): MotionSample {
  const angle = (deg * Math.PI) / 180;
  return {
    t,
    acc: { x: 0, y: 0, z: 0 },
    accG: { x: 0, y: -9.81 * Math.sin(angle), z: -9.81 * Math.cos(angle) },
    rotRate: { alpha: 0, beta: 0, gamma: 0 },
  };
}

test('is busy while the phone is tilted too far to point', () => {
  const busy = new BusyTracker(config);
  busy.update(tilted(0, 45));
  expect(busy.isBusy()).toBe(false);

  busy.update(tilted(10, 80));
  expect(busy.isBusy()).toBe(true);
  busy.update(tilted(1000, 180));
  expect(busy.isBusy()).toBe(true);

  busy.update(tilted(1010, 45));
  expect(busy.isBusy()).toBe(true);
  busy.update(tilted(1200, 45));
  expect(busy.isBusy()).toBe(false);
});
