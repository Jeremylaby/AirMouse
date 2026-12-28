import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { CursorTestPanel } from '@/features/test-screens/cursor-test/components/cursor-test-panel';
import { GestureTestPanel } from '@/features/test-screens/gesture-test/components/gesture-test-panel';
import { FloatingButton } from '@/features/test-screens/components/floating-button';
import { spacing } from '@/shared/theme';

type Panel = 'gesture' | 'cursor' | null;

export default function App() {
  const [panel, setPanel] = useState<Panel>(null);
  const close = () => setPanel(null);

  return (
    <SafeAreaProvider>
      <View style={styles.root}>
        {panel === 'gesture' && <GestureTestPanel onClose={close} />}
        {panel === 'cursor' && <CursorTestPanel onClose={close} />}
        {panel === null && (
          <View style={styles.buttons}>
            <FloatingButton label="Cursor" onPress={() => setPanel('cursor')} />
            <FloatingButton
              label="Gestures"
              onPress={() => setPanel('gesture')}
            />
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
