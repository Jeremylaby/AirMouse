import { useState } from 'react';
import { Animated, StyleSheet, View } from 'react-native';

import { simScreen } from '@/features/cursor/config';
import { colors } from '@/shared/theme';

const BALL = 14;

// Simulated desktop: dark rectangle, white ball = cursor. x, y are 0..1.
export function SimScreen({ x, y }: { x: Animated.Value; y: Animated.Value }) {
  const [size, setSize] = useState({ width: 0, height: 0 });
  const translateX = x.interpolate({
    inputRange: [0, 1],
    outputRange: [-BALL / 2, size.width - BALL / 2],
  });
  const translateY = y.interpolate({
    inputRange: [0, 1],
    outputRange: [-BALL / 2, size.height - BALL / 2],
  });

  return (
    <View style={styles.screen} onLayout={(e) => setSize(e.nativeEvent.layout)}>
      <Animated.View
        style={[styles.ball, { transform: [{ translateX }, { translateY }] }]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    width: '100%',
    aspectRatio: simScreen.width / simScreen.height,
    backgroundColor: colors.black,
  },
  ball: {
    position: 'absolute',
    width: BALL,
    height: BALL,
    borderRadius: BALL / 2,
    backgroundColor: colors.white,
  },
});
