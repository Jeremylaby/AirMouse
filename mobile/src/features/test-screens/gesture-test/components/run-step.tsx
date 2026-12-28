import { StyleSheet, Text } from 'react-native';

import { Button } from '@/features/test-screens/components/button';
import { Section } from '@/features/test-screens/gesture-test/components/section';
import {
  expectedGesture,
  expectsNoGesture,
  isLastStep,
  stepCount,
  stepNumber,
  type Run,
} from '@/features/test-screens/gesture-test/run';
import { StatusText } from '@/features/test-screens/gesture-test/components/status-text';
import {
  extraSummary,
  stepLabel,
} from '@/features/test-screens/gesture-test/labels';
import { fontSize, fontWeight, typography } from '@/shared/theme';

export function RunStep({
  run,
  onNext,
  onExit,
}: {
  run: Run;
  onNext: () => void;
  onExit: () => void;
}) {
  const expected = expectedGesture(run);
  const noGesture = expectsNoGesture(run);

  return (
    <Section title={run.sequence.name}>
      <Text style={styles.text}>
        Step {stepNumber(run)} of {stepCount(run)}
      </Text>
      <Text style={styles.gesture}>{stepLabel(expected)}</Text>
      {!noGesture && (
        <Text style={styles.text}>Moves on by itself when recognized</Text>
      )}
      {run.extra.length > 0 && <StatusText {...extraSummary(run)} />}
      {noGesture && (
        <Button label={isLastStep(run) ? 'Finish' : 'Next'} onPress={onNext} />
      )}
      <Button label="Cancel" onPress={onExit} secondary />
    </Section>
  );
}

const styles = StyleSheet.create({
  text: typography.text,
  gesture: {
    ...typography.text,
    fontSize: fontSize.xl,
    fontWeight: fontWeight.bold,
  },
});
