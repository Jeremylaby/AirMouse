import { useEffect } from 'react';
import {
  BackHandler,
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

import { SettingsForm } from '@/features/cursor-test/components/settings-form';
import { SimScreen } from '@/features/cursor-test/components/sim-screen';
import { useCursorTest } from '@/features/cursor-test/use-cursor-test';
import { LivePreview } from '@/features/gestures/components/live-preview';
import { Button } from '@/shared/components/button';
import { colors, fontSize, fontWeight, spacing } from '@/shared/theme';

export function CursorTestPanel({ onClose }: { onClose: () => void }) {
  const {
    x,
    y,
    readPreview,
    busy,
    commands,
    config,
    setConfig,
    resetConfig,
    resetKey,
    center,
  } = useCursorTest();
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
          <SimScreen x={x} y={y} />
          <View style={styles.commands}>
            <Text style={styles.hint}>Last commands</Text>
            {commands.length === 0 ? (
              <Text style={styles.mono}>-</Text>
            ) : (
              commands.map((c, i) => (
                <Text key={i} style={styles.mono}>
                  {c}
                </Text>
              ))
            )}
          </View>
          <Button label="Center" onPress={center} secondary />
          <LivePreview read={readPreview} />
          <Text style={styles.text}>Busy: {busy ? 'yes' : 'no'}</Text>
          <SettingsForm
            config={config}
            resetKey={resetKey}
            onChange={setConfig}
          />
          <Button label="Reset to defaults" onPress={resetConfig} secondary />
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
  title: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.semibold,
    color: colors.text,
  },
  text: { fontSize: fontSize.md, color: colors.text },
  hint: { fontSize: fontSize.sm, color: colors.textMuted },
  mono: {
    fontSize: fontSize.sm,
    fontVariant: ['tabular-nums'],
    color: colors.text,
  },
});
