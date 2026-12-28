import { StyleSheet, Text, View } from 'react-native';

import { SettingsForm } from '@/features/test-screens/cursor-test/components/settings-form';
import { SimScreen } from '@/features/test-screens/cursor-test/components/sim-screen';
import { useCursorTest } from '@/features/test-screens/cursor-test/hooks/use-cursor-test';
import { LivePreview } from '@/features/test-screens/components/live-preview';
import { Button } from '@/features/test-screens/components/button';
import { TestScreen } from '@/features/test-screens/components/test-screen';
import { spacing, typography } from '@/shared/theme';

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

  return (
    <TestScreen title="Cursor test" onClose={onClose}>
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
    </TestScreen>
  );
}

const styles = StyleSheet.create({
  commands: { gap: spacing.xs },
  text: typography.text,
  hint: typography.hint,
  mono: typography.mono,
});
