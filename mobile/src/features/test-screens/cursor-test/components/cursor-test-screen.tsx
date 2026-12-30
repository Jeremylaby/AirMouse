import { StyleSheet, Text, View } from 'react-native';

import { SettingsForm } from '@/features/test-screens/cursor-test/components/settings-form';
import { SimScreen } from '@/features/test-screens/cursor-test/components/sim-screen';
import { useCursorTest } from '@/features/test-screens/cursor-test/hooks/use-cursor-test';
import { LivePreview } from '@/features/test-screens/components/live-preview';
import { Button } from '@/features/test-screens/components/button';
import { TestScreen } from '@/features/test-screens/components/test-screen';
import { spacing, typography } from '@/shared/theme';

export function CursorTestScreen() {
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

  const renderCommands = () => {
    if (commands.length === 0) return <Text style={styles.mono}>-</Text>;
    return commands.map((c, i) => (
      <Text key={i} style={styles.mono}>
        {c}
      </Text>
    ));
  };

  return (
    <TestScreen>
      <SimScreen x={x} y={y} />
      <View style={styles.commands}>
        <Text style={styles.hint}>Last commands</Text>
        {renderCommands()}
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
