import { StyleSheet, Text, View } from 'react-native';

import type { MouseSession } from '@/features/hid/mouse-session';
import { touchPoints } from '@/features/hid/touch-points';
import { colors, radius, typography } from '@/shared/theme';

export function TouchSurface({ session }: { session: MouseSession }) {
  return (
    <View
      style={styles.surface}
      onTouchStart={(event) => session.fingerDown(touchPoints(event))}
      onTouchMove={(event) => session.fingersMoved(touchPoints(event))}
      onTouchEnd={(event) => session.fingerUp(touchPoints(event))}
      onTouchCancel={() => session.cancelTouch()}
    >
      <Text style={styles.hint}>Tap, hold to drag, two fingers, swipe</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  surface: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
  },
  hint: typography.hint,
});
