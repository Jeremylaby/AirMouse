import { useFocusEffect } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { useCallback, useRef, useState } from 'react';
import { Platform } from 'react-native';

import { Recorder } from '@/features/test-screens/gesture-test/recorder';
import { useGestureSession } from '@/features/test-screens/hooks/use-gesture-session';
import {
  applyGesture,
  completeStep,
  expectedGesture,
  isRecognized,
  newRun,
  type Run,
} from '@/features/test-screens/gesture-test/run';
import { gestureConfig } from '@/features/gestures/config';
import type { TestRecording } from '@/features/gestures/recording';
import type { GestureSequence } from '@/features/test-screens/gesture-test/sequence-types';
import type { GestureEvent } from '@/features/gestures/types';
import type { MotionSample } from '@/shared/motion/types';

function haptic() {
  if (Platform.OS === 'android') {
    void Haptics.performAndroidHapticsAsync(Haptics.AndroidHaptics.Confirm);
  } else {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  }
}

export function useGestureTest() {
  const [recorder] = useState(() => new Recorder(gestureConfig));

  // ref so the sample callback sees the current run
  const runRef = useRef<Run | null>(null);

  const [run, setRunState] = useState<Run | null>(null);
  const [recording, setRecording] = useState(false);
  const [recorded, setRecorded] = useState<TestRecording | null>(null);

  const setRun = useCallback((r: Run | null) => {
    runRef.current = r;
    setRunState(r);
  }, []);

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

  const handleSample = useCallback(
    (sample: MotionSample, gestures: GestureEvent[]) => {
      recorder.addSample(sample);
      for (const g of gestures) handleGesture(g, sample.t);
    },
    [recorder, handleGesture],
  );

  const { reset, lastSampleTime, readPreview } =
    useGestureSession(handleSample);

  const next = useCallback(() => {
    const r = runRef.current;
    if (r && !r.finished) finishStep(r, lastSampleTime());
  }, [finishStep, lastSampleTime]);

  const start = useCallback(
    (sequence: GestureSequence) => {
      reset();
      recorder.beginSequence(sequence.name, lastSampleTime());
      setRun(newRun(sequence));
    },
    [reset, recorder, setRun, lastSampleTime],
  );

  const startRecording = useCallback(() => {
    reset();
    const sequence = runRef.current?.finished
      ? null
      : (runRef.current?.sequence ?? null);
    if (sequence) setRun(newRun(sequence));
    recorder.start(sequence?.name ?? null, lastSampleTime());
    setRecorded(null);
    setRecording(true);
  }, [reset, recorder, setRun, lastSampleTime]);

  // the engine is reset on refocus, so a recording cannot span a tab switch
  useFocusEffect(
    useCallback(
      () => () => {
        if (recorder.isActive()) stopRecording();
      },
      [recorder, stopRecording],
    ),
  );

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
