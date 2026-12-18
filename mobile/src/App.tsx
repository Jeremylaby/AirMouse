import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { CursorTestButton } from '@/features/cursor-test/components/CursorTestButton';
import { CursorTestPanel } from '@/features/cursor-test/components/CursorTestPanel';
import { TestButton } from '@/features/gesture-test/components/TestButton';
import { TestPanel } from '@/features/gesture-test/components/TestPanel';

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
          <>
            <CursorTestButton onPress={() => setPanel('cursor')} />
            <TestButton onPress={() => setPanel('gesture')} />
          </>
        )}
      </View>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
});
