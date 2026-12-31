import { StyleSheet, Switch, View } from 'react-native';

import { NumberField } from '@/features/test-screens/cursor-test/components/number-field';
import { SettingRow } from '@/features/test-screens/cursor-test/components/setting-row';
import {
  boolFields,
  numberFields,
} from '@/features/test-screens/cursor-test/settings-fields';
import type { CursorConfig } from '@/features/cursor/config';
import { colors, radius, spacing } from '@/shared/theme';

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
          valid={(n) => valid(n, config)}
          value={config[key]}
          onChange={(n) => onChange({ ...config, [key]: n })}
        />
      ))}
      {boolFields.map(({ key, label }) => (
        <SettingRow key={key} label={label}>
          <Switch
            value={config[key]}
            onValueChange={(v) => onChange({ ...config, [key]: v })}
          />
        </SettingRow>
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
});
