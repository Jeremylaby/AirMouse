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
import { RunView } from '@/features/gesture-test/components/run-view';
import { exportRecording } from '@/features/gesture-test/export-recording';
import { useGestureTest } from '@/features/gesture-test/use-gesture-test';
import type { TestRecording } from '@/features/gestures/recording';
import { gestureSequences } from '@/features/gestures/sequences/definitions';
import { gestureLabel } from '@/features/gestures/gesture-event';
import { colors, fontSize, radius, spacing } from '@/shared/theme';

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
});
