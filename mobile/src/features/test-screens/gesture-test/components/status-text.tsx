import { StyleSheet, Text } from 'react-native';

import type { StatusLine } from '@/features/test-screens/gesture-test/labels';
import { colors, typography } from '@/shared/theme';

export function StatusText({ status, text }: StatusLine) {
  return <Text style={statusStyles[status]}>{text}</Text>;
}

const styles = StyleSheet.create({
  ok: { ...typography.text, color: colors.success },
  warn: { ...typography.text, color: colors.warning },
  error: { ...typography.text, color: colors.danger },
});

const statusStyles = {
  ok: styles.ok,
  warn: styles.warn,
  error: styles.error,
};
