import { TouchGestures } from '@/features/touch/touch-gestures';
import type { TouchPoint } from '@/features/touch/types';

const config = { swipeMinDistance: 20, holdMs: 100 };

const a: TouchPoint = { id: 'a', x: 50, y: 50 };
const b: TouchPoint = { id: 'b', x: 150, y: 50 };
const c: TouchPoint = { id: 'c', x: 250, y: 50 };

const moved = (touch: TouchPoint, dx: number, dy = 0): TouchPoint => ({
  ...touch,
  x: touch.x + dx,
  y: touch.y + dy,
});

function setup() {
  const events: string[] = [];
  const touch = new TouchGestures(config, {
    onMouse: (command) =>
      events.push(
        command.type === 'move'
          ? command.type
          : `${command.type} ${command.button}`,
      ),
    onSwipe: ({ direction }) => events.push(`swipe ${direction}`),
  });
  return { touch, events };
}

const wait = (ms: number) => jest.advanceTimersByTime(ms);

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

describe('one finger', () => {
  test('two quick taps are two left clicks', () => {
    const { touch, events } = setup();
    for (let i = 0; i < 2; i++) {
      touch.fingerDown([a]);
      wait(99);
      touch.fingersMoved([moved(a, 19)]);
      touch.fingerUp([]);
    }
    wait(1000);
    expect(events).toEqual(['click left', 'click left']);
  });

  test.each([
    [30, 10, 'right'],
    [-30, 10, 'left'],
    [10, 30, 'down'],
    [10, -30, 'up'],
  ])('move by %i, %i swipes %s once', (dx, dy, direction) => {
    const { touch, events } = setup();
    touch.fingerDown([a]);
    touch.fingersMoved([moved(a, dx, dy)]);
    touch.fingersMoved([moved(a, -3 * dx, -3 * dy)]);
    wait(1000);
    touch.fingerUp([]);
    expect(events).toEqual([`swipe ${direction}`]);
  });

  test('hold drags until finger up, movement does not swipe', () => {
    const { touch, events } = setup();
    touch.fingerDown([a]);
    wait(100);
    expect(events).toEqual(['press left']);
    touch.fingersMoved([moved(a, 100)]);
    touch.fingerUp([]);
    expect(events).toEqual(['press left', 'release left']);
  });
});

describe('two fingers', () => {
  test('tap with fingers landing and lifting apart is one right click', () => {
    const { touch, events } = setup();
    touch.fingerDown([a]);
    wait(60);
    touch.fingerDown([a, b]);
    wait(60);
    touch.fingerUp([b]);
    expect(events).toEqual([]);
    wait(30);
    touch.fingerUp([]);
    wait(1000);
    expect(events).toEqual(['click right']);
  });

  test('fingers landing in one event still tap', () => {
    const { touch, events } = setup();
    touch.fingerDown([a, b]);
    touch.fingerUp([]);
    expect(events).toEqual(['click right']);
  });

  test('moved, too long or with more fingers does nothing', () => {
    const { touch, events } = setup();
    touch.fingerDown([a]);
    touch.fingerDown([a, b]);
    touch.fingersMoved([a, moved(b, 30)]);
    touch.fingerUp([a]);
    touch.fingerUp([]);

    touch.fingerDown([a]);
    touch.fingerDown([a, b]);
    touch.fingerUp([b]);
    wait(100);
    touch.fingerUp([]);

    touch.fingerDown([a]);
    touch.fingerDown([a, b]);
    touch.fingerDown([a, b, c]);
    touch.fingerUp([a, b]);
    touch.fingerUp([a]);
    touch.fingerUp([]);

    touch.fingerDown([a]);
    touch.fingerDown([a, b]);
    touch.fingerUp([b]);
    touch.fingerDown([b, c]);
    touch.fingerUp([b]);
    touch.fingerUp([]);

    wait(1000);
    expect(events).toEqual([]);
  });

  test('second finger after a swipe adds nothing', () => {
    const { touch, events } = setup();
    touch.fingerDown([a]);
    touch.fingersMoved([moved(a, 30)]);
    touch.fingerDown([moved(a, 30), b]);
    touch.fingerUp([b]);
    touch.fingerUp([]);
    expect(events).toEqual(['swipe right']);
  });
});

describe('second finger during a drag', () => {
  test('lifting it keeps the drag', () => {
    const { touch, events } = setup();
    touch.fingerDown([a]);
    wait(100);
    touch.fingerDown([a, b]);
    touch.fingersMoved([a, moved(b, 50)]);
    touch.fingerUp([a]);
    expect(events).toEqual(['press left']);
    touch.fingerUp([]);
    expect(events).toEqual(['press left', 'release left']);
  });

  test('lifting the drag finger releases, the rest is ignored', () => {
    const { touch, events } = setup();
    touch.fingerDown([a]);
    wait(100);
    touch.fingerDown([a, b]);
    touch.fingerUp([b]);
    expect(events).toEqual(['press left', 'release left']);
    expect(touch.isCursorFrozen()).toBe(false);
    touch.fingerDown([b, c]);
    touch.fingerUp([b]);
    touch.fingerUp([]);
    wait(1000);
    expect(events).toEqual(['press left', 'release left']);
  });
});

test('a new touch after a lost finger up releases the button', () => {
  const { touch, events } = setup();
  touch.fingerDown([a]);
  wait(100);
  touch.fingerDown([b]);
  touch.fingerUp([]);
  expect(events).toEqual(['press left', 'release left', 'click left']);
});

test('cancel releases a held button once and drops a pending touch', () => {
  const { touch, events } = setup();
  touch.fingerDown([a]);
  touch.cancel();
  expect(touch.isCursorFrozen()).toBe(false);
  wait(1000);
  touch.fingerUp([]);
  expect(events).toEqual([]);

  touch.fingerDown([a]);
  wait(100);
  touch.cancel();
  touch.cancel();
  touch.fingerUp([]);
  expect(events).toEqual(['press left', 'release left']);
});

test('cursor is frozen from finger down until the last finger up or a hold', () => {
  const { touch } = setup();
  expect(touch.isCursorFrozen()).toBe(false);

  touch.fingerDown([a]);
  expect(touch.isCursorFrozen()).toBe(true);
  wait(100);
  expect(touch.isCursorFrozen()).toBe(false);
  touch.fingerUp([]);

  touch.fingerDown([a]);
  touch.fingersMoved([moved(a, 30)]);
  wait(1000);
  expect(touch.isCursorFrozen()).toBe(true);
  touch.fingerDown([a, b]);
  touch.fingerUp([b]);
  expect(touch.isCursorFrozen()).toBe(true);
  touch.fingerUp([]);
  expect(touch.isCursorFrozen()).toBe(false);

  touch.fingerDown([a, b, c]);
  expect(touch.isCursorFrozen()).toBe(true);
  touch.fingerUp([]);
  expect(touch.isCursorFrozen()).toBe(false);
});
