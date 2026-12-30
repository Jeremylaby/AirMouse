import { BottomDownRecognizer } from '@/features/gestures/recognizers/bottom-down';
import type { Pose } from '@/features/gestures/types';

const zero = { x: 0, y: 0, z: 0 };
let recognizer: BottomDownRecognizer;
let t: number;

// events while the phone stays in the pose for 200 ms
function hold(pose: Pose) {
  const events = [0, 100, 100].map((dt) => {
    t += dt;
    const rotRate = { alpha: 0, beta: 0, gamma: 0 };
    return recognizer.update({ t, acc: zero, accG: zero, rotRate }, pose);
  });
  return events.filter((event) => event !== null);
}

beforeEach(() => {
  recognizer = new BottomDownRecognizer({ holdMs: 100 });
  t = 0;
});

test('fires once when a lying phone is stood up', () => {
  hold('faceUp');
  hold('between');
  expect(hold('bottomDown')).toEqual([{ type: 'bottomDown' }]);
  expect(hold('bottomDown')).toEqual([]);

  hold('faceUp');
  expect(hold('bottomDown')).toEqual([{ type: 'bottomDown' }]);
});

test('does not fire when the phone was not lying with the screen up', () => {
  expect(hold('bottomDown')).toEqual([]);
  hold('faceDown');
  expect(hold('bottomDown')).toEqual([]);
});
