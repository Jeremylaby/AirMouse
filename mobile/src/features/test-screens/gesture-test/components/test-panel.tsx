import { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  BackHandler,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/features/test-screens/components/button';
import { LivePreview } from '@/features/test-screens/components/live-preview';
import { RunResult } from '@/features/test-screens/gesture-test/components/run-result';
import { RunStep } from '@/features/test-screens/gesture-test/components/run-step';
import { Section } from '@/features/test-screens/gesture-test/components/section';
import { SequenceList } from '@/features/test-screens/gesture-test/components/sequence-list';
import { exportRecording } from '@/features/test-screens/gesture-test/export-recording';
import { useGestureTest } from '@/features/test-screens/gesture-test/use-gesture-test';
import type { TestRecording } from '@/features/gestures/recording';
import { colors, fontSize, fontWeight, spacing } from '@/shared/theme';

export function TestPanel({ onClose }: { onClose: () => void }) {
  const {
    readPreview,
    run,
    recording,
    recorded,
    start,
    next,
    exitRun,
    toggleRecording,
  } = useGestureTest();
  const [exported, setExported] = useState<TestRecording | null>(null);
  const [exporting, setExporting] = useState(false);
  const unsaved = recording || (recorded !== null && recorded !== exported);

  const exportRecorded = async () => {
    if (!recorded || exporting) return;
    setExporting(true);
    if (await exportRecording(recorded)) setExported(recorded);
    setExporting(false);
  };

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

  const renderRun = () => {
    if (!run) return <SequenceList onSelect={start} />;
    if (run.finished) return <RunResult run={run} onExit={exitRun} />;
    return <RunStep run={run} onNext={next} onExit={exitRun} />;
  };

  return (
    <SafeAreaView style={styles.panel} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.title}>Test mode</Text>
        <Button label="Close" onPress={requestClose} secondary />
      </View>
      <LivePreview read={readPreview} />
      <ScrollView contentContainerStyle={styles.scroll}>
        <Section>
          <Button
            label={recording ? 'Stop recording' : 'Record'}
            onPress={toggleRecording}
            secondary={!recording}
          />
          <Text style={styles.hint}>
            {recording
              ? 'Recording. Start a sequence or just move the phone, then stop.'
              : 'Record raw samples, or a whole sequence run, to JSON.'}
          </Text>
          {recorded && !recording && (
            <Button
              label={
                exporting
                  ? 'Exporting…'
                  : `Export ${recorded.sequence} (${recorded.samples.length} samples)`
              }
              onPress={exportRecorded}
              disabled={exporting}
              secondary
            />
          )}
        </Section>
        {renderRun()}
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
  title: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.semibold,
    color: colors.text,
  },
  hint: { fontSize: fontSize.sm, color: colors.textMuted },
});
