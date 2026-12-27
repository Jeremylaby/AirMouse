import { StyleSheet, Text } from 'react-native';

import { Button } from '@/features/test-screens/components/button';
import { Section } from '@/features/test-screens/gesture-test/components/section';
import {
  expectedGesture,
  expectsNoGesture,
  isLastStep,
  stepCount,
  stepNumber,
  gestureList,
  type Run,
} from '@/features/test-screens/gesture-test/run';
import { stepLabel } from '@/features/test-screens/gesture-test/step-label';
import { colors, fontSize, fontWeight } from '@/shared/theme';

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
      {run.extra.length > 0 && (
        <Text style={run.passed ? styles.warn : styles.error}>
          {noGesture ? 'Unexpected' : 'Wrong'}: {gestureList(run.extra)}
        </Text>
      )}
      {noGesture && (
        <Button label={isLastStep(run) ? 'Finish' : 'Next'} onPress={onNext} />
      )}
      <Button label="Cancel" onPress={onExit} secondary />
    </Section>
  );
}

const styles = StyleSheet.create({
  text: { fontSize: fontSize.md, color: colors.text },
  gesture: {
    fontSize: fontSize.xl,
    fontWeight: fontWeight.bold,
    color: colors.text,
  },
  warn: { fontSize: fontSize.md, color: colors.warning },
  error: { fontSize: fontSize.md, color: colors.danger },
});
