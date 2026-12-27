import type { DeviceMotionMeasurement } from 'expo-sensors';
import * as Haptics from 'expo-haptics';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';

import { createRecorder } from '@/features/gesture-test/recorder';
import {
  applyGesture,
  completeStep,
  expectedGesture,
  isRecognized,
  newRun,
  type Run,
} from '@/features/gesture-test/run';
import { gestureConfig } from '@/features/gestures/config';
import { createGestureEngine } from '@/features/gestures/engine';
import type { TestRecording } from '@/features/gestures/recording';
import type { GestureSequence } from '@/features/gestures/sequences/types';
import type { GestureEvent, Pose } from '@/features/gestures/types';
import { motionConfig } from '@/features/motion/config';
import { subscribeMotion } from '@/features/motion/device-motion';
import type { MotionSample } from '@/features/motion/types';

export type Preview = {
  pose: Pose;
  lastGesture: GestureEvent | null;
  sample: MotionSample | null;
  raw: DeviceMotionMeasurement | null;
  dtMs: number;
};

// move to its own file and export it when another file needs it
function haptic() {
  if (Platform.OS === 'android') {
    void Haptics.performAndroidHapticsAsync(Haptics.AndroidHaptics.Confirm);
  } else {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  }
}

export function useGestureTest() {
  const [engine] = useState(() => createGestureEngine(gestureConfig));
  const [recorder] = useState(createRecorder);
  const latest = useRef<Omit<Preview, 'pose'>>({
    sample: null,
    raw: null,
    dtMs: 0,
    lastGesture: null,
  });

  // ref, not state: samples arrive at ~100 Hz
  const runRef = useRef<Run | null>(null);

  const [run, setRunState] = useState<Run | null>(null);
  const [recording, setRecording] = useState(false);
  const [recorded, setRecorded] = useState<TestRecording | null>(null);

  const setRun = useCallback((r: Run | null) => {
    runRef.current = r;
    setRunState(r);
  }, []);

  const now = useCallback(() => latest.current.sample?.t ?? 0, []);

  const stopRecording = useCallback(() => {
    setRecording(false);
    setRecorded(recorder.stop());
  }, [recorder]);

  const finishStep = useCallback(
    (r: Run, endT: number) => {
      recorder.endStep(r.stepIndex, expectedGesture(r), endT);
      const nextRun = completeStep(r);
      setRun(nextRun);
      if (nextRun.finished && recorder.isActive()) stopRecording();
    },
    [recorder, setRun, stopRecording],
  );

  const handleGesture = useCallback(
    (gesture: GestureEvent, t: number) => {
      latest.current.lastGesture = gesture;
      const r = runRef.current;
      if (!r || r.finished) return;
      recorder.addGesture(gesture, t);
      const updated = applyGesture(r, gesture);
      if (isRecognized(updated)) {
        haptic();
        finishStep(updated, t);
      } else {
        setRun(updated);
      }
    },
    [recorder, finishStep, setRun],
  );

  const next = useCallback(() => {
    const r = runRef.current;
    if (r && !r.finished) finishStep(r, now());
  }, [finishStep, now]);

  useEffect(() => {
    const unsubscribe = subscribeMotion(
      motionConfig.updateIntervalMs,
      (sample, raw) => {
        const l = latest.current;
        const dt = l.sample ? sample.t - l.sample.t : 0;
        if (dt > 0) l.dtMs = l.dtMs === 0 ? dt : l.dtMs * 0.95 + dt * 0.05;
        l.sample = sample;
        l.raw = raw;
        recorder.addSample(sample);
        for (const e of engine.update(sample)) handleGesture(e, sample.t);
      },
    );
    return unsubscribe;
  }, [engine, recorder, handleGesture]);

  const readPreview = useCallback(
    (): Preview => ({ ...latest.current, pose: engine.pose() }),
    [engine],
  );

  const start = useCallback(
    (sequence: GestureSequence) => {
      engine.reset();
      latest.current.lastGesture = null;
      recorder.beginSequence(sequence.name, now());
      setRun(newRun(sequence));
    },
    [engine, recorder, setRun, now],
  );

  const startRecording = useCallback(() => {
    engine.reset();
    const sequence = runRef.current?.finished
      ? null
      : (runRef.current?.sequence ?? null);
    if (sequence) setRun(newRun(sequence));
    recorder.start(sequence?.name ?? null, now());
    setRecorded(null);
    setRecording(true);
  }, [engine, recorder, setRun, now]);

  const toggleRecording = useCallback(() => {
    if (recorder.isActive()) stopRecording();
    else startRecording();
  }, [recorder, startRecording, stopRecording]);

  const exitRun = useCallback(() => {
    recorder.endSequence();
    setRun(null);
  }, [recorder, setRun]);

  return {
    readPreview,
    run,
    recording,
    recorded,
    start,
    next,
    exitRun,
    toggleRecording,
  };
}
