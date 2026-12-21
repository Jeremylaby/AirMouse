import { gestureConfig } from '@/features/gestures/config';
import { gestureSequences } from '@/features/gestures/sequences/definitions';
import { SequenceMatcher } from '@/features/gestures/sequences/matcher';
import { matchPoseRules } from '@/features/gestures/sequences/poseRules';
import type { GestureSequence } from '@/features/gestures/sequences/types';

const within = gestureConfig.sequence.defaultWithinMs;
const names = (m: GestureSequence[]) => m.map((s) => s.name);

test('roll left + swing right within limit', () => {
  const m = new SequenceMatcher(gestureSequences, within);
  m.push('rollLeft', 0);
  expect(names(m.push('swingRight', 1000))).toContain(
    'Roll left + swing right',
  );
});

test('too slow does not match', () => {
  const m = new SequenceMatcher(gestureSequences, within);
  m.push('rollLeft', 0);
  expect(names(m.push('swingRight', 2000))).not.toContain(
    'Roll left + swing right',
  );
});

test('events are not reused by the same sequence', () => {
  const seq = [
    { name: 'three', gestures: ['swingRight', 'swingRight', 'swingRight'] },
  ] as GestureSequence[];
  const m = new SequenceMatcher(seq, within);
  const hits = [0, 100, 200, 300, 400, 500].map(
    (t) => m.push('swingRight', t).length,
  );
  expect(hits).toEqual([0, 0, 1, 0, 0, 1]);
});

test('withinMs defaults from config', () => {
  const seq: GestureSequence[] = [
    { name: 'flip and back', gestures: ['flipDown', 'flipUp'] },
  ];
  const m = new SequenceMatcher(seq, 500);
  m.push('flipDown', 0);
  expect(m.push('flipUp', 600)).toEqual([]);
  m.push('flipDown', 1000);
  expect(names(m.push('flipUp', 1400))).toEqual(['flip and back']);
});

test('test-only sequences with null never match', () => {
  const m = new SequenceMatcher(gestureSequences, within);
  for (const t of ['shake', 'flipDown', 'rollLeft'] as const)
    expect(names(m.push(t, 0))).not.toContain('Pointing only');
});

test('pose rule: every swing while on left side', () => {
  const rules = [
    {
      id: 'sideSwing',
      poses: ['onSideLeft' as const],
      gestures: ['swingLeft' as const, 'swingRight' as const],
    },
  ];
  expect(matchPoseRules(rules, 'onSideLeft', 'swingRight')).toEqual(rules);
  expect(matchPoseRules(rules, 'onSideRight', 'swingRight')).toEqual([]);
  expect(matchPoseRules(rules, 'onSideLeft', 'shake')).toEqual([]);
});
