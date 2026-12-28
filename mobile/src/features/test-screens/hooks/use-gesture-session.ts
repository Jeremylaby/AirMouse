import { useFocusEffect } from 'expo-router';
import type { DeviceMotionMeasurement } from 'expo-sensors';
import { useCallback, useEffect, useRef, useState } from 'react';

import type { Preview } from '@/features/test-screens/types';
import { gestureConfig } from '@/features/gestures/config';
import { createGestureEngine } from '@/features/gestures/engine';
import type { GestureEvent } from '@/features/gestures/types';
import { motionConfig } from '@/shared/motion/config';
import { subscribeMotion } from '@/shared/motion/device-motion';
import type { MotionSample } from '@/shared/motion/types';

type Latest = Omit<Preview, 'pose'>;

type OnSample = (
  sample: MotionSample,
  gestures: GestureEvent[],
  busy: boolean,
) => void;

function smoothDt(prev: number, dt: number) {
  return prev === 0 ? dt : prev * 0.95 + dt * 0.05;
}

function trackSample(
  latest: Latest,
  sample: MotionSample,
  raw: DeviceMotionMeasurement,
) {
  const dt = latest.sample ? sample.t - latest.sample.t : 0;
  if (dt > 0) latest.dtMs = smoothDt(latest.dtMs, dt);
  latest.sample = sample;
  latest.raw = raw;
}

export function useGestureSession(onSample: OnSample) {
  const [engine] = useState(() => createGestureEngine(gestureConfig));
  // ref, not state: samples arrive at ~100 Hz
  const latest = useRef<Latest>({
    sample: null,
    raw: null,
    dtMs: 0,
    lastGesture: null,
  });
  // ref so the subscription stays while the callback changes
  const onSampleRef = useRef(onSample);
  useEffect(() => {
    onSampleRef.current = onSample;
  }, [onSample]);

  // Tabs keep inactive screens mounted, and the sensor interval is global.
  useFocusEffect(
    useCallback(() => {
      // drop state from before the blur so the first dt is not huge
      engine.reset();
      latest.current.sample = null;
      latest.current.raw = null;
      return subscribeMotion(motionConfig.updateIntervalMs, (sample, raw) => {
        trackSample(latest.current, sample, raw);
        const gestures = engine.update(sample);
        latest.current.lastGesture =
          gestures.at(-1) ?? latest.current.lastGesture;
        onSampleRef.current(sample, gestures, engine.isBusy());
      });
    }, [engine]),
  );

  const reset = useCallback(() => {
    engine.reset();
    latest.current.lastGesture = null;
  }, [engine]);

  const isBusy = useCallback(() => engine.isBusy(), [engine]);

  const lastSampleTime = useCallback(() => latest.current.sample?.t ?? 0, []);

  const readPreview = useCallback(
    (): Preview => ({ ...latest.current, pose: engine.pose() }),
    [engine],
  );

  return { reset, isBusy, lastSampleTime, readPreview };
}
