import { StyleSheet, Switch, Text, View } from 'react-native';

import { NumberField } from '@/features/test-screens/cursor-test/components/number-field';
import {
  boolFields,
  numberFields,
} from '@/features/test-screens/cursor-test/settings-fields';
import type { CursorConfig } from '@/features/cursor/config';
import { colors, fontSize, radius, spacing } from '@/shared/theme';

export function SettingsForm({
  config,
  onChange,
}: {
  config: CursorConfig;
  onChange: (c: CursorConfig) => void;
}) {
  return (
    <View style={styles.box}>
      {numberFields.map(({ key, label, valid }) => (
        <NumberField
          key={key}
          label={label}
          valid={valid}
          value={config[key]}
          onChange={(n) => onChange({ ...config, [key]: n })}
        />
      ))}
      {boolFields.map(({ key, label }) => (
        <View key={key} style={styles.row}>
          <Text style={styles.label}>{label}</Text>
          <Switch
            value={config[key]}
            onValueChange={(v) => onChange({ ...config, [key]: v })}
          />
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    gap: spacing.sm,
    padding: spacing.sm,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  label: { fontSize: fontSize.md, color: colors.text },
});
