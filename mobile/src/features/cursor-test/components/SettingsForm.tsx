import { useState } from 'react';
import { StyleSheet, Switch, Text, TextInput, View } from 'react-native';

import type { CursorConfig } from '@/features/cursor/config';
import { colors, fontSize, radius, spacing } from '@/shared/theme';

type NumberKey = 'sensitivity' | 'deadzone' | 'smoothing';
type BoolKey = 'invertX' | 'invertY' | 'freezeWhenBusy';

const numbers: { key: NumberKey; label: string }[] = [
  { key: 'sensitivity', label: 'Sensitivity (px/deg)' },
  { key: 'deadzone', label: 'Deadzone (deg/s)' },
  { key: 'smoothing', label: 'Smoothing (0..1)' },
];

const bools: { key: BoolKey; label: string }[] = [
  { key: 'invertX', label: 'Invert X' },
  { key: 'invertY', label: 'Invert Y' },
  { key: 'freezeWhenBusy', label: 'Freeze when busy' },
];

function NumberField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (n: number) => void;
}) {
  // Text is kept apart so "1." and "" can be typed; valid numbers apply live.
  const [text, setText] = useState(String(value));
  const [seen, setSeen] = useState(value);
  if (value !== seen) {
    // Changed from outside (reset) or by typing.
    setSeen(value);
    if (Number(text.replace(',', '.')) !== value) setText(String(value));
  }
  return (
    <View style={styles.row}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        style={styles.input}
        value={text}
        keyboardType="numbers-and-punctuation"
        onChangeText={(t) => {
          setText(t);
          const n = Number(t.replace(',', '.'));
          if (t.trim() !== '' && Number.isFinite(n)) onChange(n);
        }}
      />
    </View>
  );
}

export function SettingsForm({
  config,
  onChange,
}: {
  config: CursorConfig;
  onChange: (c: CursorConfig) => void;
}) {
  return (
    <View style={styles.box}>
      {numbers.map(({ key, label }) => (
        <NumberField
          key={key}
          label={label}
          value={config[key]}
          onChange={(n) => onChange({ ...config, [key]: n })}
        />
      ))}
      {bools.map(({ key, label }) => (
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
  input: {
    minWidth: 80,
    padding: spacing.xs,
    textAlign: 'right',
    fontSize: fontSize.md,
    color: colors.text,
    borderRadius: radius.sm,
    backgroundColor: colors.background,
  },
});
