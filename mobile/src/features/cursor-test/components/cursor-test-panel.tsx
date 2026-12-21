import { useEffect, useState } from 'react';
import {
  Animated,
  BackHandler,
  Switch,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  SafeAreaView,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';

import {
  simScreen,
  useCursorTest,
} from '@/features/cursor-test/use-cursor-test';
import type { CursorConfig } from '@/features/cursor/config';
import { LivePreview } from '@/features/gestures/components/live-preview';
import { Button } from '@/shared/components/button';
import { colors, fontSize, radius, spacing } from '@/shared/theme';

const BALL = 14;

// x, y in 0..1
function SimScreen({ x, y }: { x: Animated.Value; y: Animated.Value }) {
  const [size, setSize] = useState({ width: 0, height: 0 });
  const translateX = x.interpolate({
    inputRange: [0, 1],
    outputRange: [-BALL / 2, size.width - BALL / 2],
  });
  const translateY = y.interpolate({
    inputRange: [0, 1],
    outputRange: [-BALL / 2, size.height - BALL / 2],
  });

  return (
    <View
      style={simStyles.screen}
      onLayout={(e) => setSize(e.nativeEvent.layout)}
    >
      <Animated.View
        style={[
          simStyles.ball,
          { transform: [{ translateX }, { translateY }] },
        ]}
      />
    </View>
  );
}

const simStyles = StyleSheet.create({
  screen: {
    width: '100%',
    aspectRatio: simScreen.width / simScreen.height,
    backgroundColor: colors.black,
  },
  ball: {
    position: 'absolute',
    width: BALL,
    height: BALL,
    borderRadius: BALL / 2,
    backgroundColor: colors.white,
  },
});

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
    label: 'Smoothing (0 to 0.99)',
    valid: (n) => n >= 0 && n <= 0.99,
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
  // text kept apart from the value so "1." can be typed
  const [text, setText] = useState(String(value));
  const n = Number(text.replace(',', '.'));
  const ok = text.trim() !== '' && Number.isFinite(n) && valid(n);
  return (
    <View style={settingsStyles.row}>
      <Text style={settingsStyles.label}>{label}</Text>
      <TextInput
        style={[settingsStyles.input, !ok && settingsStyles.inputInvalid]}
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

function SettingsForm({
  config,
  resetKey,
  onChange,
}: {
  config: CursorConfig;
  resetKey: number;
  onChange: (c: CursorConfig) => void;
}) {
  return (
    <View style={settingsStyles.box}>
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
        <View key={key} style={settingsStyles.row}>
          <Text style={settingsStyles.label}>{label}</Text>
          <Switch
            value={config[key]}
            onValueChange={(v) => onChange({ ...config, [key]: v })}
          />
        </View>
      ))}
    </View>
  );
}

const settingsStyles = StyleSheet.create({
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

export function CursorTestPanel({ onClose }: { onClose: () => void }) {
  const t = useCursorTest();
  const insets = useSafeAreaInsets();

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      onClose();
      return true;
    });
    return () => sub.remove();
  }, [onClose]);

  return (
    <SafeAreaView style={styles.panel} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.title}>Cursor test</Text>
        <Button label="Close" onPress={onClose} secondary />
      </View>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'android' ? 'height' : undefined}
      >
        <ScrollView
          contentContainerStyle={[
            styles.scroll,
            { paddingBottom: spacing.md + insets.bottom },
          ]}
          automaticallyAdjustKeyboardInsets
          keyboardShouldPersistTaps="handled"
        >
          <SimScreen x={t.x} y={t.y} />
          <View style={styles.commands}>
            <Text style={styles.hint}>Last commands</Text>
            {t.commands.length === 0 ? (
              <Text style={styles.mono}>-</Text>
            ) : (
              t.commands.map((c, i) => (
                <Text key={i} style={styles.mono}>
                  {c}
                </Text>
              ))
            )}
          </View>
          <Button label="Center" onPress={t.center} secondary />
          <LivePreview preview={t.preview} />
          <Text style={styles.text}>Busy: {t.busy ? 'yes' : 'no'}</Text>
          <SettingsForm
            config={t.config}
            resetKey={t.resetKey}
            onChange={t.setConfig}
          />
          <Button label="Reset to defaults" onPress={t.resetConfig} secondary />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  panel: {
    ...StyleSheet.absoluteFill,
    backgroundColor: colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.sm,
  },
  flex: { flex: 1 },
  scroll: { padding: spacing.md, gap: spacing.md },
  commands: { gap: spacing.xs },
  title: { fontSize: fontSize.lg, fontWeight: '600', color: colors.text },
  text: { fontSize: fontSize.md, color: colors.text },
  hint: { fontSize: fontSize.sm, color: colors.textMuted },
  mono: {
    fontSize: fontSize.sm,
    fontVariant: ['tabular-nums'],
    color: colors.text,
  },
});
