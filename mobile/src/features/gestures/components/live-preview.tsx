import { useEffect, useState } from 'react';
import type { DeviceMotionMeasurement } from 'expo-sensors';
import { StyleSheet, Text, View } from 'react-native';

import { gestureLabel } from '@/features/gestures/gesture-event';
import type { GestureEvent, Pose } from '@/features/gestures/types';
import { gravity } from '@/features/motion/physics';
import type { MotionSample, Vec3 } from '@/features/motion/types';
import { colors, fontSize, fontWeight, spacing } from '@/shared/theme';

export type Preview = {
  pose: Pose;
  lastGesture: GestureEvent | null;
  sample: MotionSample | null;
  raw: DeviceMotionMeasurement | null;
  dtMs: number;
};

const PREVIEW_INTERVAL_MS = 100;

const fmt = (n: number) => n.toFixed(2);
const vec = (v: Vec3) => `${fmt(v.x)}  ${fmt(v.y)}  ${fmt(v.z)}`;

function usePolledPreview(read: () => Preview) {
  const [preview, setPreview] = useState(read);
  useEffect(() => {
    const timer = setInterval(() => setPreview(read()), PREVIEW_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [read]);
  return preview;
}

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
  main: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    color: colors.text,
  },
  mono: {
    fontSize: fontSize.sm,
    fontVariant: ['tabular-nums'],
    color: colors.textMuted,
  },
});
