import type { DeviceMotionMeasurement } from 'expo-sensors';
import { useCallback, useRef } from 'react';

import type { Preview } from '@/features/test-screens/components/live-preview';
import type { GestureEngine } from '@/features/gestures/engine';
import type { GestureEvent } from '@/features/gestures/types';
import type { MotionSample } from '@/features/motion/types';

export function useMotionPreview(engine: GestureEngine) {
  // ref, not state: samples arrive at ~100 Hz
  const latest = useRef<Omit<Preview, 'pose'>>({
    sample: null,
    raw: null,
    dtMs: 0,
    lastGesture: null,
  });

  const trackSample = useCallback(
    (sample: MotionSample, raw: DeviceMotionMeasurement) => {
      const l = latest.current;
      const dt = l.sample ? sample.t - l.sample.t : 0;
      if (dt > 0) l.dtMs = l.dtMs === 0 ? dt : l.dtMs * 0.95 + dt * 0.05;
      l.sample = sample;
      l.raw = raw;
    },
    [],
  );

  const setLastGesture = useCallback((gesture: GestureEvent | null) => {
    latest.current.lastGesture = gesture;
  }, []);

  const lastSampleTime = useCallback(() => latest.current.sample?.t ?? 0, []);

  const readPreview = useCallback(
    (): Preview => ({ ...latest.current, pose: engine.pose() }),
    [engine],
  );

  return { trackSample, setLastGesture, lastSampleTime, readPreview };
}
