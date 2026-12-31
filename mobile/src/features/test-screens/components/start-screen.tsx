import { useRouter } from 'expo-router';
import { Platform, StyleSheet, View } from 'react-native';

import { Button } from '@/shared/components/button';
import { colors, spacing } from '@/shared/theme';

export function StartScreen() {
  const router = useRouter();

  return (
    <View style={styles.screen}>
      {Platform.OS === 'android' && (
        <Button label="Bluetooth mouse" onPress={() => router.push('/mouse')} />
      )}
      <Button label="Tests" onPress={() => router.push('/tests/gestures')} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    justifyContent: 'center',
    gap: spacing.md,
    padding: spacing.md,
    backgroundColor: colors.background,
  },
});
