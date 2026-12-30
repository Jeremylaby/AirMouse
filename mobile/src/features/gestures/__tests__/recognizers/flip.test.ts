import { FlipRecognizer } from '@/features/gestures/recognizers/flip';
import type { Pose } from '@/features/gestures/types';

const zero = { x: 0, y: 0, z: 0 };

test('is busy from the flip down until the flip up', () => {
  const flip = new FlipRecognizer({
    trigger: 'once',
    holdDownMs: 100,
    holdUpMs: 100,
  });
  const hold = (pose: Pose, from: number) =>
    [from, from + 100].map((t) =>
      flip.update(
        { t, acc: zero, accG: zero, rotRate: { alpha: 0, beta: 0, gamma: 0 } },
        pose,
      ),
    );

  hold('faceUp', 0);
  expect(flip.isBusy()).toBe(false);

  expect(hold('faceDown', 200)[1]).toEqual({ type: 'flip', direction: 'down' });
  expect(flip.isBusy()).toBe(true);
  hold('between', 1000);
  expect(flip.isBusy()).toBe(true);

  expect(hold('faceUp', 2000)[1]).toEqual({ type: 'flip', direction: 'up' });
  expect(flip.isBusy()).toBe(false);
});
