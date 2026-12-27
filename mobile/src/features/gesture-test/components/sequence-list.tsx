import { Pressable, StyleSheet, Text } from 'react-native';

import { Section } from '@/features/gesture-test/components/section';
import { sequenceSteps } from '@/features/gesture-test/run';
import { gestureSequences } from '@/features/gestures/sequences/definitions';
import type { GestureSequence } from '@/features/gestures/sequences/types';
import { colors, fontSize, radius, spacing } from '@/shared/theme';

export function SequenceList({
  onSelect,
}: {
  onSelect: (sequence: GestureSequence) => void;
}) {
  return (
    <Section title="Sequences">
      {gestureSequences.map((s) => (
        <Pressable key={s.name} style={styles.item} onPress={() => onSelect(s)}>
          <Text style={styles.text}>{s.name}</Text>
          <Text style={styles.hint}>{sequenceSteps(s)}</Text>
        </Pressable>
      ))}
    </Section>
  );
}

const styles = StyleSheet.create({
  item: {
    padding: spacing.sm,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
  },
  text: { fontSize: fontSize.md, color: colors.text },
  hint: { fontSize: fontSize.sm, color: colors.textMuted },
});
