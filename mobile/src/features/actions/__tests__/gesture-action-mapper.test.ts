import { GestureActionMapper } from '@/features/actions/gesture-action-mapper';
import type { Action, GestureActionConfig } from '@/features/actions/types';

const config: GestureActionConfig = {
  motion: [
    { sequence: [{ type: 'shake' }], action: 'back' },
    { sequence: [{ type: 'shake' }, { type: 'shake' }], action: 'forward' },
  ],
  swipes: { up: 'overview' },
  sequenceTimeoutMs: 100,
};

function setup() {
  const mapper = new GestureActionMapper(config);
  const actions: Action[] = [];
  const unsubscribe = mapper.subscribe((action) => actions.push(action));
  return { mapper, actions, unsubscribe };
}

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

test('motion sequences and swipes go to one stream', () => {
  const { mapper, actions } = setup();
  mapper.motionGesture({ type: 'shake' });
  mapper.swipe({ type: 'swipe', direction: 'up' });
  mapper.swipe({ type: 'swipe', direction: 'down' });
  expect(actions).toEqual(['overview']);
  jest.advanceTimersByTime(100);
  expect(actions).toEqual(['overview', 'back']);
});

test('reset drops a waiting sequence', () => {
  const { mapper, actions } = setup();
  mapper.motionGesture({ type: 'shake' });
  mapper.reset();
  jest.advanceTimersByTime(1000);
  expect(actions).toEqual([]);
});

test('unsubscribe stops only its own listener', () => {
  const { mapper, actions, unsubscribe } = setup();
  const other = jest.fn();
  mapper.subscribe(other);
  unsubscribe();
  mapper.swipe({ type: 'swipe', direction: 'up' });
  expect(actions).toEqual([]);
  expect(other).toHaveBeenCalledWith('overview');
});
