import type { Action } from '@/features/actions/types';
import type { GestureEvent } from '@/features/gestures/types';
import { MouseSession } from '@/features/hid/mouse-session';
import type { TouchPoint } from '@/features/touch/types';
import type { HostOutput, KeyCombo, MouseCommand } from '@/shared/host/types';
import type { MotionSample } from '@/shared/motion/types';

// Fakes with the smallest behavior the wiring needs. The real classes have
// their own tests.
const mockTouch = {
  frozen: false,
  cancel: jest.fn(),
  onMouse: (_command: MouseCommand) => {},
  onSwipe: (_swipe: { type: 'swipe'; direction: 'left' }) => {},
};
const mockMapper = {
  motionGesture: jest.fn(),
  swipe: jest.fn(),
  reset: jest.fn(),
  emit: (_action: Action) => {},
};
const mockFilter = {
  onAppAction: (_action: Action) => {},
  onHostAction: (_action: Action) => {},
};
const mockShortcut: KeyCombo = { modifiers: ['meta'], key: 'tab' };

jest.mock('@/features/touch/touch-gestures', () => ({
  TouchGestures: class {
    constructor(_config: unknown, outputs: Partial<typeof mockTouch>) {
      Object.assign(mockTouch, outputs);
    }
    fingerDown() {
      mockTouch.frozen = true;
    }
    fingersMoved() {
      mockTouch.onSwipe({ type: 'swipe', direction: 'left' });
    }
    fingerUp() {
      mockTouch.frozen = false;
      mockTouch.onMouse({ type: 'click', button: 'left' });
    }
    cancel() {
      mockTouch.frozen = false;
      mockTouch.cancel();
    }
    isCursorFrozen() {
      return mockTouch.frozen;
    }
  },
}));

jest.mock('@/features/actions/gesture-action-mapper', () => ({
  GestureActionMapper: class {
    motionGesture = mockMapper.motionGesture;
    swipe = mockMapper.swipe;
    reset = mockMapper.reset;
    subscribe(listener: (action: Action) => void) {
      mockMapper.emit = listener;
      return () => {};
    }
  },
}));

jest.mock('@/features/actions/action-filter', () => ({
  ActionFilter: class {
    constructor(outputs: typeof mockFilter) {
      Object.assign(mockFilter, outputs);
    }
    route(action: Action) {
      if (action === 'recenter') mockFilter.onAppAction(action);
      else mockFilter.onHostAction(action);
    }
  },
}));

jest.mock('@/features/actions/shortcut-resolver', () => ({
  ShortcutResolver: class {
    private os: string | null = null;
    setHostOs(os: string | null) {
      this.os = os;
    }
    resolve() {
      return this.os && mockShortcut;
    }
  },
}));

const finger: TouchPoint = { id: '0', x: 10, y: 10 };
const flipUp: GestureEvent = { type: 'flip', direction: 'up' };

class FakeOutput implements HostOutput {
  mouse: MouseCommand[] = [];
  keys: KeyCombo[] = [];

  sendMouse(command: MouseCommand): void {
    this.mouse.push(command);
  }

  sendKeys(keys: KeyCombo): void {
    this.keys.push(keys);
  }
}

let output: FakeOutput;
let session: MouseSession;
let t: number;

// phone lies flat and turns at a constant 100 deg/s
function turn(samples: number, gestures: GestureEvent[] = []): MouseCommand[] {
  const sentBefore = output.mouse.length;
  for (let i = 0; i < samples; i++) {
    t += 10;
    const sample: MotionSample = {
      t,
      acc: { x: 0, y: 0, z: 0 },
      accG: { x: 0, y: 0, z: 9.81 },
      rotRate: { alpha: 0, beta: 0, gamma: 100 },
    };
    session.motionSample(sample, gestures, false);
  }
  return output.mouse.slice(sentBefore);
}

beforeEach(() => {
  jest.clearAllMocks();
  mockTouch.frozen = false;
  output = new FakeOutput();
  session = new MouseSession(output);
  t = 1000;
});

test('phone motion moves the mouse', () => {
  const moves = turn(10);
  expect(moves.length).toBeGreaterThan(0);
  expect(moves.every((command) => command.type === 'move')).toBe(true);
});

test('motion during the freeze is dropped, without a jump afterwards', () => {
  const firstMoves = turn(3);
  session.fingerDown([finger]);
  expect(turn(50)).toEqual([]);

  session.cancelTouch();
  expect(turn(3)).toEqual(firstMoves);
});

test('motion gestures reach the mapper during the freeze', () => {
  session.fingerDown([finger]);
  turn(1, [{ type: 'shake' }]);
  expect(mockMapper.motionGesture).toHaveBeenCalledWith({ type: 'shake' });
});

test('touch buttons go to the output and swipes to the mapper', () => {
  session.fingerDown([finger]);
  session.fingersMoved([finger]);
  session.fingerUp([]);
  expect(output.mouse).toEqual([{ type: 'click', button: 'left' }]);
  expect(mockMapper.swipe).toHaveBeenCalledWith({
    type: 'swipe',
    direction: 'left',
  });
});

test('center from the cursor controller is not sent', () => {
  turn(5);
  expect(turn(1, [flipUp])).toEqual([]);
});

test('recenter restarts the cursor and sends nothing to the host', () => {
  const firstMoves = turn(3);
  session.setHostOs('macos');
  mockMapper.emit('recenter');
  expect(output.keys).toEqual([]);
  expect(turn(3)).toEqual(firstMoves);
});

test('host actions become shortcuts once the OS is known', () => {
  mockMapper.emit('switchApp');
  expect(output.keys).toEqual([]);

  session.setHostOs('macos');
  mockMapper.emit('switchApp');
  expect(output.keys).toEqual([mockShortcut]);
});

test('reset cancels touches, the pending sequence and the motion', () => {
  const firstMoves = turn(3);
  session.reset();
  expect(mockTouch.cancel).toHaveBeenCalledTimes(1);
  expect(mockMapper.reset).toHaveBeenCalledTimes(1);
  expect(turn(3)).toEqual(firstMoves);
});
