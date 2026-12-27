import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { SettingsForm } from '@/features/test-screens/cursor-test/components/settings-form';
import { SimScreen } from '@/features/test-screens/cursor-test/components/sim-screen';
import { useCursorTest } from '@/features/test-screens/cursor-test/use-cursor-test';
import { LivePreview } from '@/features/test-screens/components/live-preview';
import { Button } from '@/features/test-screens/components/button';
import { TestScreen } from '@/features/test-screens/components/test-screen';
import { colors, fontSize, spacing } from '@/shared/theme';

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
    center,
  } = useCursorTest();
  const insets = useSafeAreaInsets();

  return (
    <TestScreen title="Cursor test" onClose={onClose}>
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
          <SettingsForm config={config} onChange={setConfig} />
          <Button label="Reset to defaults" onPress={resetConfig} secondary />
        </ScrollView>
      </KeyboardAvoidingView>
    </TestScreen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  scroll: { padding: spacing.md, gap: spacing.md },
  commands: { gap: spacing.xs },
  text: { fontSize: fontSize.md, color: colors.text },
  hint: { fontSize: fontSize.sm, color: colors.textMuted },
  mono: {
    fontSize: fontSize.sm,
    fontVariant: ['tabular-nums'],
    color: colors.text,
  },
});
