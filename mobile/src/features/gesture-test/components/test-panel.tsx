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

import { Button } from '@/features/gesture-test/components/button';
import { LivePreview } from '@/features/gesture-test/components/live-preview';
import { RunResult } from '@/features/gesture-test/components/run-result';
import { RunStep } from '@/features/gesture-test/components/run-step';
import { Section } from '@/features/gesture-test/components/section';
import { exportRecording } from '@/features/gesture-test/export-recording';
import { useGestureTest } from '@/features/gesture-test/use-gesture-test';
import type { TestRecording } from '@/features/gestures/recording';
import { gestureSequences } from '@/features/gestures/sequences/definitions';
import { gestureLabel } from '@/features/gestures/gesture-event';
import { colors, fontSize, fontWeight, radius, spacing } from '@/shared/theme';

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
      <LivePreview read={t.readPreview} />
      <ScrollView contentContainerStyle={styles.scroll}>
        <Section>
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
        </Section>
        {t.run?.finished ? (
          <RunResult run={t.run} onExit={t.exitRun} />
        ) : t.run ? (
          <RunStep run={t.run} onNext={t.next} onExit={t.exitRun} />
        ) : (
          <Section title="Sequences">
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
          </Section>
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
  item: {
    padding: spacing.sm,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
  },
  title: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.semibold,
    color: colors.text,
  },
  text: { fontSize: fontSize.md, color: colors.text },
  hint: { fontSize: fontSize.sm, color: colors.textMuted },
});
