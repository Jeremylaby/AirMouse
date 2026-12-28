import { StyleSheet, Text } from 'react-native';

import { Button } from '@/features/test-screens/components/button';
import { Section } from '@/features/test-screens/gesture-test/components/section';
import { StatusText } from '@/features/test-screens/gesture-test/components/status-text';
import { stepSummary } from '@/features/test-screens/gesture-test/labels';
import { stepCount, type Run } from '@/features/test-screens/gesture-test/run';
import { typography } from '@/shared/theme';

export function RunResult({ run, onExit }: { run: Run; onExit: () => void }) {
  const ok = run.results.filter((r) => r.passed).length;

  return (
    <Section title={`${run.sequence.name}: result`}>
      <Text style={styles.text}>
        {ok} of {stepCount(run)} steps passed
      </Text>
      {run.results.map((r, i) => (
        <StatusText key={i} {...stepSummary(r, i)} />
      ))}
      <Button label="Back to list" onPress={onExit} />
    </Section>
  );
}

const styles = StyleSheet.create({
  text: typography.text,
});
