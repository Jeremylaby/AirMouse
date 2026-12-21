import { StyleSheet, Text, View } from 'react-native';

import { Button } from '@/features/gesture-test/components/button';
import type { Run } from '@/features/gesture-test/use-gesture-test';
import { gestureLabel, isSameGesture } from '@/features/gestures/gesture-event';
import type { GestureEvent } from '@/features/gestures/types';
import { colors, fontSize, spacing } from '@/shared/theme';

function extraGestures(
  expected: GestureEvent | null,
  received: GestureEvent[],
) {
  return received.filter((g) => !expected || !isSameGesture(g, expected));
}

const name = (g: GestureEvent | null) =>
  g ? gestureLabel(g) : 'nothing (pointing only)';
const labels = (gs: GestureEvent[]) => gs.map(gestureLabel).join(', ');

export function RunView({
  run,
  onNext,
  onExit,
}: {
  run: Run;
  onNext: () => void;
  onExit: () => void;
}) {
  const { sequence, step } = run;
  const total = sequence.gestures.length;

  if (run.finished) {
    const ok = run.results.filter((r) => r.passed).length;
    return (
      <View style={styles.section}>
        <Text style={styles.title}>{sequence.name}: result</Text>
        <Text style={styles.text}>
          {ok} of {total} steps passed
        </Text>
        {run.results.map((r, i) => {
          const extra = extraGestures(r.expected, r.received);
          const warn = r.passed && extra.length > 0;
          return (
            <Text
              key={i}
              style={!r.passed ? styles.error : warn ? styles.warn : styles.ok}
            >
              {r.passed ? '✓' : '✗'} {i + 1}. {name(r.expected)}
              {warn
                ? ` with extra: ${labels(extra)} (fails replay)`
                : r.received.length > 0
                  ? ` (got: ${labels(r.received)})`
                  : ''}
            </Text>
          );
        })}
        <Button label="Back to list" onPress={onExit} />
      </View>
    );
  }

  const expected = sequence.gestures[step];
  const wrong = extraGestures(expected, run.received);

  return (
    <View style={styles.section}>
      <Text style={styles.title}>{sequence.name}</Text>
      <Text style={styles.text}>
        Step {step + 1} of {total}
      </Text>
      <Text style={styles.gesture}>{name(expected)}</Text>
      {expected !== null && (
        <Text style={styles.text}>Moves on by itself when recognized</Text>
      )}
      {wrong.length > 0 && (
        <Text style={run.passed ? styles.warn : styles.error}>
          {expected === null ? 'Unexpected' : 'Wrong'}: {labels(wrong)}
        </Text>
      )}
      {expected === null && (
        <Button
          label={step + 1 === total ? 'Finish' : 'Next'}
          onPress={onNext}
        />
      )}
      <Button label="Cancel" onPress={onExit} secondary />
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: spacing.sm },
  title: { fontSize: fontSize.lg, fontWeight: '600', color: colors.text },
  text: { fontSize: fontSize.md, color: colors.text },
  gesture: { fontSize: fontSize.xl, fontWeight: '700', color: colors.text },
  ok: { fontSize: fontSize.md, color: colors.success },
  warn: { fontSize: fontSize.md, color: colors.warning },
  error: { fontSize: fontSize.md, color: colors.danger },
});
