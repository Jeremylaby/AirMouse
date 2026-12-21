import { StyleSheet, Text, View } from 'react-native';

import type { Preview } from '@/features/gesture-test/useGestureTest';
import { gestureLabel } from '@/features/gestures/gestureEvent';
import type { Vec3 } from '@/features/motion/types';
import { gravity } from '@/features/motion/physics';
import { colors, fontSize, spacing } from '@/shared/theme';

const fmt = (n: number) => n.toFixed(2);
const vec = (v: Vec3) => `${fmt(v.x)}  ${fmt(v.y)}  ${fmt(v.z)}`;

// Pose, last gesture and raw DeviceMotion fields (plan step 0.1).
export function LivePreview({ preview }: { preview: Preview }) {
  const { sample, raw } = preview;
  return (
    <View style={styles.box}>
      <Text style={styles.main}>
        Pose: {preview.pose} | Last:{' '}
        {preview.lastGesture ? gestureLabel(preview.lastGesture) : '-'}
      </Text>
      {sample && raw ? (
        <>
          <Text style={styles.mono}>acc (x y z): {vec(sample.acc)}</Text>
          <Text style={styles.mono}>accG (x y z): {vec(sample.accG)}</Text>
          <Text style={styles.mono}>
            accG-acc (x y z): {vec(gravity(sample))}
          </Text>
          <Text style={styles.mono}>
            rotationRate (a b g):{' '}
            {`${fmt(sample.rotRate.alpha)}  ${fmt(sample.rotRate.beta)}  ${fmt(sample.rotRate.gamma)}`}
          </Text>
          <Text style={styles.mono}>
            interval: {fmt(raw.interval)} | measured dt: {fmt(preview.dtMs)} ms
          </Text>
        </>
      ) : (
        <Text style={styles.mono}>No motion data</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    gap: spacing.xs,
    padding: spacing.sm,
    backgroundColor: colors.surface,
  },
  main: { fontSize: fontSize.md, fontWeight: '600', color: colors.text },
  mono: {
    fontSize: fontSize.sm,
    fontVariant: ['tabular-nums'],
    color: colors.textMuted,
  },
});
