import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/features/test-screens/components/button';
import { colors, spacing } from '@/shared/theme';

export function StartScreen() {
  const router = useRouter();

  return (
    <View style={styles.screen}>
      <Button label="Tests" onPress={() => router.push('/tests/gestures')} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    justifyContent: 'center',
    padding: spacing.md,
    backgroundColor: colors.background,
  },
});
