import { StyleSheet, Text } from 'react-native';

import { Button } from '@/features/test-screens/components/button';
import { Section } from '@/features/test-screens/gesture-test/components/section';
import {
  stepCount,
  stepSummary,
  type Run,
  type StepSummary,
} from '@/features/test-screens/gesture-test/run';
import { colors, fontSize } from '@/shared/theme';

const ResultRow = ({ status, text }: StepSummary) => (
  <Text style={statusStyles[status]}>{text}</Text>
);

export function RunResult({ run, onExit }: { run: Run; onExit: () => void }) {
  const ok = run.results.filter((r) => r.passed).length;

  return (
    <Section title={`${run.sequence.name}: result`}>
      <Text style={styles.text}>
        {ok} of {stepCount(run)} steps passed
      </Text>
      {run.results.map((r, i) => (
        <ResultRow key={i} {...stepSummary(r, i)} />
      ))}
      <Button label="Back to list" onPress={onExit} />
    </Section>
  );
}

const styles = StyleSheet.create({
  text: { fontSize: fontSize.md, color: colors.text },
  ok: { fontSize: fontSize.md, color: colors.success },
  warn: { fontSize: fontSize.md, color: colors.warning },
  error: { fontSize: fontSize.md, color: colors.danger },
});

const statusStyles = {
  ok: styles.ok,
  warn: styles.warn,
  error: styles.error,
};
