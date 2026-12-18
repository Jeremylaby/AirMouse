import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { CursorTestButton } from '@/features/cursor-test/components/CursorTestButton';
import { CursorTestPanel } from '@/features/cursor-test/components/CursorTestPanel';
import { TestButton } from '@/features/gesture-test/components/TestButton';
import { TestPanel } from '@/features/gesture-test/components/TestPanel';
import { spacing } from '@/shared/theme';

type Panel = 'gesture' | 'cursor' | null;

export default function App() {
  const [panel, setPanel] = useState<Panel>(null);

  return (
    <SafeAreaProvider>
      <View style={styles.root}>
        {panel === 'gesture' && <TestPanel onClose={() => setPanel(null)} />}
        {panel === 'cursor' && (
          <CursorTestPanel onClose={() => setPanel(null)} />
        )}
        {panel === null && (
          <View style={styles.buttons}>
            <CursorTestButton onPress={() => setPanel('cursor')} />
            <TestButton onPress={() => setPanel('gesture')} />
          </View>
        )}
      </View>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  buttons: {
    position: 'absolute',
    right: spacing.md,
    bottom: spacing.xl,
    alignItems: 'flex-end',
    gap: spacing.sm,
  },
});
