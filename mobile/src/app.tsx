import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { TestButton } from '@/features/gesture-test/components/test-button';
import { TestPanel } from '@/features/gesture-test/components/test-panel';

export default function App() {
  const [testOpen, setTestOpen] = useState(false);

  return (
    <SafeAreaProvider>
      <View style={styles.root}>
        {testOpen ? (
          <TestPanel onClose={() => setTestOpen(false)} />
        ) : (
          <TestButton onPress={() => setTestOpen(true)} />
        )}
      </View>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
});
