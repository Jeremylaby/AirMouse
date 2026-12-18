import { Pressable, StyleSheet, Text } from 'react-native';

import { colors, fontSize, radius, spacing } from '@/shared/theme';

// Floating button, bottom-right, directly above the gesture TestButton.
export function CursorTestButton({ onPress }: { onPress: () => void }) {
  return (
    <Pressable style={styles.button} onPress={onPress}>
      <Text style={styles.label}>Test 2</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    position: 'absolute',
    right: spacing.md,
    // TestButton sits at bottom xl and is about xl + sm tall; keep a gap.
    bottom: spacing.xl + spacing.xl + spacing.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.full,
    backgroundColor: colors.accent,
  },
  label: { color: colors.onAccent, fontSize: fontSize.md, fontWeight: '600' },
});
