import { SequenceMatcher } from '@/features/actions/sequence-matcher';
import type { Action, MotionBinding } from '@/features/actions/types';
import type { GestureEvent } from '@/features/gestures/types';

const timeoutMs = 100;

const gestures: Record<string, GestureEvent> = {
  A: { type: 'shake' },
  B: { type: 'roll', direction: 'left' },
  C: { type: 'roll', direction: 'right' },
  D: { type: 'flip', direction: 'up' },
};

const toGestures = (letters: string) => [...letters].map((l) => gestures[l]);

function setup(actions: Record<string, Action>) {
  const bindings: MotionBinding[] = Object.entries(actions).map(
    ([letters, action]) => ({ sequence: toGestures(letters), action }),
  );
  const fired: Action[] = [];
  const matcher = new SequenceMatcher(bindings, timeoutMs, (action) =>
    fired.push(action),
  );
  const add = (letters: string) =>
    toGestures(letters).forEach((gesture) => matcher.add(gesture));
  return { matcher, add, fired };
}

const wait = (ms: number) => jest.advanceTimersByTime(ms);

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

test('fires at once when no longer sequence starts the same', () => {
  const { add, fired } = setup({ A: 'back', BC: 'forward' });
  add('A');
  expect(fired).toEqual(['back']);
  add('BC');
  expect(fired).toEqual(['back', 'forward']);
  wait(1000);
  expect(fired).toHaveLength(2);
});

test('waits for a longer sequence, each gesture restarts the timeout', () => {
  const { add, fired } = setup({ A: 'back', ABC: 'forward' });
  add('A');
  wait(99);
  expect(fired).toEqual([]);
  add('B');
  wait(99);
  add('C');
  expect(fired).toEqual(['forward']);

  add('A');
  wait(100);
  expect(fired).toEqual(['forward', 'back']);
});

test.each([
  ['next gesture starts over', 'AD', ['back', 'overview'], []],
  ['unfinished sequence', 'AB', [], ['back', 'forward']],
  [
    'unfinished sequence, then another',
    'ABD',
    ['back', 'forward', 'overview'],
    [],
  ],
  ['repeated start', 'AABC', ['back', 'switchApp'], []],
] as [string, string, Action[], Action[]][])(
  'keeps all gestures: %s',
  (_, letters, atOnce, afterTimeout) => {
    const { add, fired } = setup({
      A: 'back',
      ABC: 'switchApp',
      B: 'forward',
      D: 'overview',
    });
    add(letters);
    expect(fired).toEqual(atOnce);
    wait(100);
    expect(fired).toEqual([...atOnce, ...afterTimeout]);
  },
);

test('gestures left after a match can start a longer sequence', () => {
  const { add, fired } = setup({ A: 'back', ABC: 'switchApp', BD: 'forward' });
  add('ABD');
  expect(fired).toEqual(['back', 'forward']);
});

test('unbound gestures are dropped', () => {
  const { add, fired } = setup({ AB: 'back' });
  add('CACAAB');
  expect(fired).toEqual(['back']);
  add('A');
  wait(100);
  add('B');
  expect(fired).toEqual(['back']);
});

test('reset drops a waiting sequence', () => {
  const { matcher, add, fired } = setup({ A: 'back', AB: 'forward' });
  add('A');
  matcher.reset();
  wait(1000);
  add('B');
  expect(fired).toEqual([]);
});
