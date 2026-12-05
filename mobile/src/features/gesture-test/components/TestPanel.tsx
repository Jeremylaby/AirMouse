import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { exportRecording } from '@/features/gesture-test/exportRecording';
import { LivePreview } from '@/features/gesture-test/components/LivePreview';
import {
  useGestureTest,
  type Run,
} from '@/features/gesture-test/useGestureTest';
import { gestureSequences } from '@/features/gestures/sequences/definitions';
import type { GestureType } from '@/features/gestures/types';
import { colors, fontSize, radius, spacing } from '@/shared/theme';

function Button({
  label,
  onPress,
  disabled,
  secondary,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  secondary?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={[
        styles.button,
        secondary && styles.buttonSecondary,
        disabled && styles.buttonDisabled,
      ]}
    >
      <Text style={[styles.buttonLabel, secondary && styles.secondaryLabel]}>
        {label}
      </Text>
    </Pressable>
  );
}

const name = (g: GestureType | null) => g ?? 'nothing (pointing only)';

function RunView({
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
        {run.results.map((r, i) => (
          <Text key={i} style={r.passed ? styles.ok : styles.error}>
            {r.passed ? '✓' : '✗'} {i + 1}. {name(r.expected)}
            {r.received.length > 0 ? ` (got: ${r.received.join(', ')})` : ''}
          </Text>
        ))}
        <Button label="Back to list" onPress={onExit} />
      </View>
    );
  }

  const expected = sequence.gestures[step];
  const wrong = run.received.filter((g) => g !== expected);
  const nextEnabled = expected === null || run.passed;

  return (
    <View style={styles.section}>
      <Text style={styles.title}>{sequence.name}</Text>
      <Text style={styles.text}>
        Step {step + 1} of {total}
      </Text>
      <Text style={styles.gesture}>
        {name(expected)}
        {expected !== null && run.passed ? ' ✓' : ''}
      </Text>
      {wrong.length > 0 && (
        <Text style={styles.error}>
          {expected === null ? 'Unexpected' : 'Wrong'}: {wrong.join(', ')}
        </Text>
      )}
      <Button
        label={step + 1 === total ? 'Finish' : 'Next'}
        onPress={onNext}
        disabled={!nextEnabled}
      />
      <Button label="Cancel" onPress={onExit} secondary />
    </View>
  );
}

// Overlay on top of the current view. Not a route.
export function TestPanel({ onClose }: { onClose: () => void }) {
  const t = useGestureTest();

  return (
    <View style={styles.panel}>
      <View style={styles.header}>
        <Text style={styles.title}>Test mode</Text>
        <Button label="Close" onPress={onClose} secondary />
      </View>
      <LivePreview preview={t.preview} />
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.section}>
          <Button
            label={t.recording ? 'Stop recording' : 'Record'}
            onPress={t.toggleRecording}
            secondary={!t.recording}
          />
          <Text style={styles.hint}>
            {t.recording
              ? 'Recording. Start a sequence or just move the phone, then stop.'
              : 'Record raw samples, or a whole sequence run, to JSON.'}
          </Text>
          {t.recorded && !t.recording && (
            <Button
              label={`Export ${t.recorded.sequence} (${t.recorded.samples.length} samples)`}
              onPress={() => void exportRecording(t.recorded!)}
              secondary
            />
          )}
        </View>
        {t.run ? (
          <RunView run={t.run} onNext={t.next} onExit={t.exitRun} />
        ) : (
          <View style={styles.section}>
            <Text style={styles.title}>Sequences</Text>
            {gestureSequences.map((s) => (
              <Pressable
                key={s.name}
                style={styles.item}
                onPress={() => t.start(s)}
              >
                <Text style={styles.text}>{s.name}</Text>
                <Text style={styles.hint}>
                  {s.gestures.map((g) => g ?? 'nothing').join(' → ')}
                </Text>
              </Pressable>
            ))}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    ...StyleSheet.absoluteFill,
    paddingTop: spacing.xl,
    backgroundColor: colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.sm,
  },
  scroll: { padding: spacing.md, gap: spacing.md },
  section: { gap: spacing.sm },
  item: {
    padding: spacing.sm,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
  },
  title: { fontSize: fontSize.lg, fontWeight: '600', color: colors.text },
  text: { fontSize: fontSize.md, color: colors.text },
  hint: { fontSize: fontSize.sm, color: colors.textMuted },
  gesture: { fontSize: fontSize.xl, fontWeight: '700', color: colors.text },
  ok: { fontSize: fontSize.md, color: colors.success },
  error: { fontSize: fontSize.md, color: colors.danger },
  button: {
    alignItems: 'center',
    padding: spacing.sm,
    borderRadius: radius.md,
    backgroundColor: colors.accent,
  },
  buttonSecondary: { backgroundColor: colors.surface },
  buttonDisabled: { backgroundColor: colors.disabled },
  buttonLabel: {
    fontSize: fontSize.md,
    fontWeight: '600',
    color: colors.onAccent,
  },
  secondaryLabel: { color: colors.accent },
});
