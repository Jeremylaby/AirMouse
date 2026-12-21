import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  BackHandler,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  useGestureTest,
  type Preview,
  type Run,
} from '@/features/gesture-test/use-gesture-test';
import type { TestRecording } from '@/features/gestures/recording';
import { gestureSequences } from '@/features/gestures/sequences/definitions';
import { gestureLabel, isSameGesture } from '@/features/gestures/gesture-event';
import type { GestureEvent } from '@/features/gestures/types';
import { gravity } from '@/features/motion/physics';
import type { Vec3 } from '@/features/motion/types';
import { colors, fontSize, radius, spacing } from '@/shared/theme';

function extraGestures(
  expected: GestureEvent | null,
  received: GestureEvent[],
) {
  return received.filter((g) => !expected || !isSameGesture(g, expected));
}

async function exportRecording(rec: TestRecording): Promise<boolean> {
  try {
    if (!(await Sharing.isAvailableAsync())) {
      Alert.alert('Export failed', 'Sharing is not available on this device.');
      return false;
    }
    const slug = rec.sequence.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const file = new File(
      Paths.cache,
      `${rec.platform}-${slug}-${Date.now()}.json`,
    );
    file.create({ overwrite: true });
    await file.write(JSON.stringify(rec));
    await Sharing.shareAsync(file.uri, {
      mimeType: 'application/json',
      UTI: 'public.json',
    });
    return true;
  } catch (e) {
    Alert.alert('Export failed', e instanceof Error ? e.message : String(e));
    return false;
  }
}

const fmt = (n: number) => n.toFixed(2);
const vec = (v: Vec3) => `${fmt(v.x)}  ${fmt(v.y)}  ${fmt(v.z)}`;

function LivePreview({ preview }: { preview: Preview }) {
  const { sample, raw } = preview;
  return (
    <View style={styles.previewBox}>
      <Text style={styles.previewMain}>
        Pose: {preview.pose} | Last:{' '}
        {preview.lastGesture ? gestureLabel(preview.lastGesture) : '-'}
      </Text>
      {sample && raw ? (
        <>
          <Text style={styles.previewMono}>acc (x y z): {vec(sample.acc)}</Text>
          <Text style={styles.previewMono}>
            accG (x y z): {vec(sample.accG)}
          </Text>
          <Text style={styles.previewMono}>
            accG-acc (x y z): {vec(gravity(sample))}
          </Text>
          <Text style={styles.previewMono}>
            rotationRate (a b g):{' '}
            {`${fmt(sample.rotRate.alpha)}  ${fmt(sample.rotRate.beta)}  ${fmt(sample.rotRate.gamma)}`}
          </Text>
          <Text style={styles.previewMono}>
            interval: {fmt(raw.interval)} | measured dt: {fmt(preview.dtMs)} ms
          </Text>
        </>
      ) : (
        <Text style={styles.previewMono}>No motion data</Text>
      )}
    </View>
  );
}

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

const name = (g: GestureEvent | null) =>
  g ? gestureLabel(g) : 'nothing (pointing only)';
const labels = (gs: GestureEvent[]) => gs.map(gestureLabel).join(', ');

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

export function TestPanel({ onClose }: { onClose: () => void }) {
  const t = useGestureTest();
  const [exported, setExported] = useState<TestRecording | null>(null);
  const unsaved =
    t.recording || (t.recorded !== null && t.recorded !== exported);

  const requestClose = useCallback(() => {
    if (!unsaved) {
      onClose();
      return;
    }
    Alert.alert('Discard recording?', 'It has not been exported.', [
      { text: 'Keep', style: 'cancel' },
      { text: 'Discard', style: 'destructive', onPress: onClose },
    ]);
  }, [unsaved, onClose]);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      requestClose();
      return true;
    });
    return () => sub.remove();
  }, [requestClose]);

  return (
    <SafeAreaView style={styles.panel} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.title}>Test mode</Text>
        <Button label="Close" onPress={requestClose} secondary />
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
              onPress={() => {
                const rec = t.recorded!;
                void exportRecording(rec).then((ok) => ok && setExported(rec));
              }}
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
                  {s.gestures
                    .map((g) => (g ? gestureLabel(g) : 'nothing'))
                    .join(' → ')}
                </Text>
              </Pressable>
            ))}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  panel: {
    ...StyleSheet.absoluteFill,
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
  warn: { fontSize: fontSize.md, color: colors.warning },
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
  previewBox: {
    gap: spacing.xs,
    padding: spacing.sm,
    backgroundColor: colors.surface,
  },
  previewMain: { fontSize: fontSize.md, fontWeight: '600', color: colors.text },
  previewMono: {
    fontSize: fontSize.sm,
    fontVariant: ['tabular-nums'],
    color: colors.textMuted,
  },
});
