import { readdirSync, readFileSync } from 'fs';
import { join } from 'path';

import { createGestureEngine } from '@/features/gestures/engine';
import type { TestRecording } from '@/features/gestures/recording';
import type { GestureType } from '@/features/gestures/types';

// Replays phone recordings through the engine with the current config
// (not the recorded one), so tuning is checked against all recordings.
// Each step must get exactly its expected gesture; null step → nothing.
const dir = join(__dirname, '__fixtures__', 'recordings');
const files = readdirSync(dir).filter((f) => f.endsWith('.json'));

// .each rejects an empty table.
if (files.length === 0) test('no recordings yet', () => {});
else
  describe.each(files)('%s', (file) => {
    const rec = JSON.parse(
      readFileSync(join(dir, file), 'utf8'),
    ) as TestRecording;
    const engine = createGestureEngine();
    const events: { type: GestureType; t: number }[] = [];
    for (const s of rec.samples)
      for (const e of engine.update(s)) events.push({ type: e.type, t: s.t });

    // A step is (startT, endT]: test mode ends a step on the sample of its
    // passing gesture, and a tap belongs to the step it ends.
    test.each(rec.steps)('step $index: $expected', (step) => {
      const got = events
        .filter((e) => e.t > step.startT && e.t <= step.endT)
        .map((e) => e.type);
      expect(got).toEqual(step.expected === null ? [] : [step.expected]);
    });

    test('no gestures outside the steps', () => {
      const outside = events.filter(
        (e) => !rec.steps.some((st) => e.t > st.startT && e.t <= st.endT),
      );
      expect(outside).toEqual([]);
    });
  });
