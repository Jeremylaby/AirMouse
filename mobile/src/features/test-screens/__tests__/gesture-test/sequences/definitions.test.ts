import { gestureSequences } from '@/features/test-screens/gesture-test/sequences/definitions';

test('every sequence has a unique name and at least one step', () => {
  const names = gestureSequences.map((s) => s.name);
  expect(new Set(names).size).toBe(names.length);
  for (const s of gestureSequences)
    expect(s.gestures.length).toBeGreaterThan(0);
});
