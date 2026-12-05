import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { TestButton } from '@/features/gesture-test/components/TestButton';
import { TestPanel } from '@/features/gesture-test/components/TestPanel';

export default function App() {
  const [testOpen, setTestOpen] = useState(false);

  return (
    <View style={styles.root}>
      {testOpen ? (
        <TestPanel onClose={() => setTestOpen(false)} />
      ) : (
        <TestButton onPress={() => setTestOpen(true)} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
});
