import { useState } from 'react';
import { StyleSheet, Switch, Text, TextInput, View } from 'react-native';

import type { CursorConfig } from '@/features/cursor/config';
import { colors, fontSize, radius, spacing } from '@/shared/theme';

type NumberKey = 'sensitivity' | 'deadzone' | 'smoothing';
type BoolKey = 'invertX' | 'invertY' | 'freezeWhenBusy';

const numbers: {
  key: NumberKey;
  label: string;
  valid: (n: number) => boolean;
}[] = [
  { key: 'sensitivity', label: 'Sensitivity (> 0)', valid: (n) => n > 0 },
  { key: 'deadzone', label: 'Deadzone (>= 0)', valid: (n) => n >= 0 },
  {
    key: 'smoothing',
    label: 'Smoothing (0 to <1)',
    valid: (n) => n >= 0 && n < 1,
  },
];

const bools: { key: BoolKey; label: string }[] = [
  { key: 'invertX', label: 'Invert X' },
  { key: 'invertY', label: 'Invert Y' },
  { key: 'freezeWhenBusy', label: 'Freeze when busy' },
];

function NumberField({
  label,
  value,
  valid,
  onChange,
}: {
  label: string;
  value: number;
  valid: (n: number) => boolean;
  onChange: (n: number) => void;
}) {
  // Text is kept apart so "1." can be typed. Only valid numbers apply live;
  // blur (and reset, via key) shows the applied value again.
  const [text, setText] = useState(String(value));
  const n = Number(text.replace(',', '.'));
  const ok = text.trim() !== '' && Number.isFinite(n) && valid(n);
  return (
    <View style={styles.row}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        style={[styles.input, !ok && styles.inputInvalid]}
        value={text}
        keyboardType="numbers-and-punctuation"
        onBlur={() => setText(String(value))}
        onChangeText={(t) => {
          setText(t);
          const v = Number(t.replace(',', '.'));
          if (t.trim() !== '' && Number.isFinite(v) && valid(v)) onChange(v);
        }}
      />
    </View>
  );
}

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
      {numbers.map(({ key, label, valid }) => (
        <NumberField
          key={`${key}-${resetKey}`}
          label={label}
          valid={valid}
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
    borderWidth: 1,
    borderColor: colors.background,
  },
  inputInvalid: { borderColor: colors.danger },
});
