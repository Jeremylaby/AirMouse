import { StyleSheet, Switch, Text, View } from 'react-native';

import { NumberField } from '@/features/cursor-test/components/number-field';
import {
  boolFields,
  numberFields,
} from '@/features/cursor-test/settings-fields';
import type { CursorConfig } from '@/features/cursor/config';
import { colors, fontSize, radius, spacing } from '@/shared/theme';

export function SettingsForm({
  config,
  resetKey,
  onChange,
}: {
  config: CursorConfig;
  resetKey: number;
  onChange: (c: CursorConfig) => void;
}) {
  return (
    <View style={styles.box}>
      {numberFields.map(({ key, label, valid }) => (
        <NumberField
          key={`${key}-${resetKey}`}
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
