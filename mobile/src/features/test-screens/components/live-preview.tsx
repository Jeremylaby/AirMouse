import { StyleSheet, Text, View } from 'react-native';

import { gestureLabel } from '@/features/gestures/gesture-event';
import type { Preview } from '@/features/test-screens/types';
import { usePolledPreview } from '@/features/test-screens/hooks/use-polled-preview';
import { gravity } from '@/shared/motion/physics';
import type { Vec3 } from '@/shared/motion/types';
import { colors, fontWeight, spacing, typography } from '@/shared/theme';

const fmt = (n: number) => n.toFixed(2);
const vec = (v: Vec3) => `${fmt(v.x)}  ${fmt(v.y)}  ${fmt(v.z)}`;

export function LivePreview({ read }: { read: () => Preview }) {
  const preview = usePolledPreview(read);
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
  main: { ...typography.text, fontWeight: fontWeight.semibold },
  mono: { ...typography.mono, color: colors.textMuted },
});
