import {
  addToLog,
  formatEntry,
} from '@/features/test-screens/cursor-test/command-log';

const move = (dx: number, dy: number) => ({ type: 'move' as const, dx, dy });

test('merges moves while merging is allowed', () => {
  const log = addToLog(addToLog([], move(1, 2), true), move(3, -1), true);
  expect(log).toEqual([{ type: 'move', dx: 4, dy: 1, n: 2 }]);
});

test('starts a new entry when merging is not allowed', () => {
  const log = addToLog(addToLog([], move(1, 2), true), move(3, -1), false);
  expect(log).toHaveLength(2);
});

test('center is its own entry and stops merging', () => {
  let log = addToLog([], move(1, 1), true);
  log = addToLog(log, { type: 'center' }, true);
  log = addToLog(log, move(2, 2), true);
  expect(log.map((e) => e.type)).toEqual(['move', 'center', 'move']);
});

test('ignores zero moves and keeps the last five entries', () => {
  let log = addToLog([], move(0, 0), true);
  expect(log).toEqual([]);
  for (let i = 0; i < 7; i++) log = addToLog(log, move(i + 1, 0), false);
  expect(log).toHaveLength(5);
  expect(log[0]).toMatchObject({ dx: 7 });
});

test('formats entries', () => {
  expect(formatEntry({ type: 'center' })).toBe('center');
  expect(formatEntry({ type: 'move', dx: 3, dy: -1, n: 2 })).toBe(
    'move dx=3.0 dy=-1.0 (x2)',
  );
});
