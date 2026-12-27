import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { TestPanel } from '@/features/gesture-test/components/test-panel';
import { FloatingButton } from '@/shared/components/floating-button';
import { spacing } from '@/shared/theme';

export default function App() {
  const [testOpen, setTestOpen] = useState(false);

  return (
    <SafeAreaProvider>
      <View style={styles.root}>
        {testOpen ? (
          <TestPanel onClose={() => setTestOpen(false)} />
        ) : (
          <View style={styles.buttons}>
            <FloatingButton label="Test" onPress={() => setTestOpen(true)} />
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
  },
});
