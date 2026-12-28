import { useCallback, useEffect, useRef, useState } from 'react';

import type { Preview } from '@/features/test-screens/types';
import { gestureConfig } from '@/features/gestures/config';
import { createGestureEngine } from '@/features/gestures/engine';
import type { GestureEvent } from '@/features/gestures/types';
import { motionConfig } from '@/shared/motion/config';
import { subscribeMotion } from '@/shared/motion/device-motion';
import type { MotionSample } from '@/shared/motion/types';

type OnSample = (
  sample: MotionSample,
  gestures: GestureEvent[],
  busy: boolean,
) => void;

export function useGestureSession(onSample: OnSample) {
  const [engine] = useState(() => createGestureEngine(gestureConfig));
  // ref, not state: samples arrive at ~100 Hz
  const latest = useRef<Omit<Preview, 'pose'>>({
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

  useEffect(() => {
    const unsubscribe = subscribeMotion(
      motionConfig.updateIntervalMs,
      (sample, raw) => {
        const l = latest.current;
        const dt = l.sample ? sample.t - l.sample.t : 0;
        if (dt > 0) l.dtMs = l.dtMs === 0 ? dt : l.dtMs * 0.95 + dt * 0.05;
        l.sample = sample;
        l.raw = raw;
        const gestures = engine.update(sample);
        for (const g of gestures) l.lastGesture = g;
        onSampleRef.current(sample, gestures, engine.isBusy());
      },
    );
    return unsubscribe;
  }, [engine]);

  const reset = useCallback(() => {
    engine.reset();
    latest.current.lastGesture = null;
  }, [engine]);

  const lastSampleTime = useCallback(() => latest.current.sample?.t ?? 0, []);

  const readPreview = useCallback(
    (): Preview => ({ ...latest.current, pose: engine.pose() }),
    [engine],
  );

  return { engine, reset, lastSampleTime, readPreview };
}
