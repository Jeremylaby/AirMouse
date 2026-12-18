import { useEffect } from 'react';
import {
  BackHandler,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  SafeAreaView,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';

import { SettingsForm } from '@/features/cursor-test/components/SettingsForm';
import { SimScreen } from '@/features/cursor-test/components/SimScreen';
import { useCursorTest } from '@/features/cursor-test/useCursorTest';
import { LivePreview } from '@/features/gesture-test/components/LivePreview';
import { colors, fontSize, radius, spacing } from '@/shared/theme';

function Button({
  label,
  onPress,
  secondary,
}: {
  label: string;
  onPress: () => void;
  secondary?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={[styles.button, secondary && styles.buttonSecondary]}
    >
      <Text style={[styles.buttonLabel, secondary && styles.secondaryLabel]}>
        {label}
      </Text>
    </Pressable>
  );
}

// Overlay on top of the current view. Not a route.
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
  button: {
    alignItems: 'center',
    padding: spacing.sm,
    borderRadius: radius.md,
    backgroundColor: colors.accent,
  },
  buttonSecondary: { backgroundColor: colors.surface },
  buttonLabel: {
    fontSize: fontSize.md,
    fontWeight: '600',
    color: colors.onAccent,
  },
  secondaryLabel: { color: colors.accent },
});
