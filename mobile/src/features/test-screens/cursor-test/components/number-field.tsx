import { useState } from 'react';
import { StyleSheet, TextInput } from 'react-native';

import { SettingRow } from '@/features/test-screens/cursor-test/components/setting-row';
import {
  fieldStatus,
  parseNumber,
} from '@/features/test-screens/cursor-test/settings-fields';
import { colors, fontSize, radius, spacing } from '@/shared/theme';

export function NumberField({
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
  // text kept apart from the value so "1." can be typed
  const [text, setText] = useState(String(value));
  const [shownValue, setShownValue] = useState(value);
  if (value !== shownValue) {
    setShownValue(value);
    if (parseNumber(text, valid) !== value) setText(String(value));
  }

  const changeText = (next: string) => {
    setText(next);
    const n = parseNumber(next, valid);
    if (n !== null) onChange(n);
  };

  return (
    <SettingRow label={label}>
      <TextInput
        style={[styles.input, statusStyles[fieldStatus(text, valid)]]}
        value={text}
        keyboardType="numbers-and-punctuation"
        onBlur={() => setText(String(value))}
        onChangeText={changeText}
      />
    </SettingRow>
  );
}

const styles = StyleSheet.create({
  input: {
    minWidth: 80,
    padding: spacing.xs,
    textAlign: 'right',
    fontSize: fontSize.md,
    color: colors.text,
    borderRadius: radius.sm,
    backgroundColor: colors.background,
    borderWidth: 1,
  },
  inputValid: { borderColor: colors.background },
  inputInvalid: { borderColor: colors.danger },
});

const statusStyles = {
  valid: styles.inputValid,
  invalid: styles.inputInvalid,
};
