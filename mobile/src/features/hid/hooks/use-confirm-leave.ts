import { usePreventRemove } from 'expo-router';
import { useState } from 'react';
import { Alert } from 'react-native';

// Swiping near the screen edge is easily taken for the back gesture.
export function useConfirmLeave() {
  const [leaving, setLeaving] = useState(false);

  usePreventRemove(!leaving, ({ repeat }) => {
    Alert.alert('Stop using the mouse?', 'The computer will be disconnected.', [
      { text: 'Stay', style: 'cancel' },
      {
        text: 'Leave',
        onPress: () => {
          setLeaving(true);
          repeat();
        },
      },
    ]);
  });
}
