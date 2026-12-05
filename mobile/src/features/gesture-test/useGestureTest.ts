import type { DeviceMotionMeasurement } from 'expo-sensors';
import * as Haptics from 'expo-haptics';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';

import { gestureConfig } from '@/features/gestures/config';
import { createGestureEngine } from '@/features/gestures/engine';
import type { StepRecord, TestRecording } from '@/features/gestures/recording';
import type { GestureSequence } from '@/features/gestures/sequences/types';
import type { GestureType } from '@/features/gestures/types';
import { subscribeMotion } from '@/features/motion/deviceMotion';
import type { MotionSample, Pose } from '@/features/motion/types';

const PREVIEW_INTERVAL_MS = 100;

export type Preview = {
  pose: Pose;
  lastGesture: GestureType | null;
  sample: MotionSample | null;
  raw: DeviceMotionMeasurement | null;
  dtMs: number; // measured time between samples
};

export type StepResult = {
  expected: GestureType | null;
  received: GestureType[];
  passed: boolean;
};

export type Run = {
  sequence: GestureSequence;
  step: number;
  received: GestureType[]; // all gestures seen in the current step
  passed: boolean; // expected gesture recognized (null step: nothing received)
  results: StepResult[]; // finished steps
  finished: boolean;
};

function haptic() {
  if (Platform.OS === 'android') {
    void Haptics.performAndroidHapticsAsync(Haptics.AndroidHaptics.Confirm);
  } else {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  }
}

function isPassed(expected: GestureType | null, received: GestureType[]) {
  return expected === null
    ? received.length === 0
    : received.includes(expected);
}

// Gestures other than the expected one. A passed step with extras would fail
// replay, which wants exactly the expected gesture and nothing else.
export function extraGestures(
  expected: GestureType | null,
  received: GestureType[],
) {
  return received.filter((g) => g !== expected);
}

export function useGestureTest() {
  const engine = useRef(createGestureEngine(gestureConfig));
  const latest = useRef<{
    sample: MotionSample | null;
    raw: DeviceMotionMeasurement | null;
    dtMs: number;
    lastGesture: GestureType | null;
  }>({ sample: null, raw: null, dtMs: 0, lastGesture: null });

  // Mutable run/recording data lives in refs: samples arrive at ~100 Hz.
  const runRef = useRef<Run | null>(null);
  const recordingRef = useRef(false);
  const samples = useRef<MotionSample[]>([]);
  const steps = useRef<StepRecord[]>([]);
  const stepStartT = useRef(0);
  const stepEvents = useRef<{ type: GestureType; t: number }[]>([]);
  const recordedSequence = useRef('Raw');

  const [preview, setPreview] = useState<Preview>({
    pose: 'between',
    lastGesture: null,
    sample: null,
    raw: null,
    dtMs: 0,
  });
  const [run, setRunState] = useState<Run | null>(null);
  const [recording, setRecording] = useState(false);
  const [recorded, setRecorded] = useState<TestRecording | null>(null);

  const setRun = useCallback((r: Run | null) => {
    runRef.current = r;
    setRunState(r);
  }, []);

  const handleGesture = useCallback(
    (type: GestureType) => {
      latest.current.lastGesture = type;
      const r = runRef.current;
      if (!r || r.finished) return;
      stepEvents.current.push({ type, t: latest.current.sample?.t ?? 0 });
      const expected = r.sequence.gestures[r.step];
      const wasPassed = r.passed;
      const received = [...r.received, type];
      const passed = isPassed(expected, received);
      if (passed && !wasPassed && expected !== null) haptic();
      setRun({ ...r, received, passed });
    },
    [setRun],
  );

  useEffect(() => {
    const eng = engine.current;
    const unsubscribe = subscribeMotion(
      gestureConfig.sensor.updateIntervalMs,
      (sample, raw) => {
        const l = latest.current;
        if (l.sample) {
          const dt = sample.t - l.sample.t;
          l.dtMs = l.dtMs === 0 ? dt : l.dtMs * 0.95 + dt * 0.05;
        }
        l.sample = sample;
        l.raw = raw;
        if (recordingRef.current) samples.current.push(sample);
        for (const e of eng.update(sample)) handleGesture(e.type);
      },
    );
    const timer = setInterval(() => {
      const l = latest.current;
      setPreview({
        pose: eng.pose(),
        lastGesture: l.lastGesture,
        sample: l.sample,
        raw: l.raw,
        dtMs: l.dtMs,
      });
    }, PREVIEW_INTERVAL_MS);
    return () => {
      unsubscribe();
      clearInterval(timer);
    };
  }, [handleGesture]);

  const startStep = useCallback(() => {
    stepStartT.current = latest.current.sample?.t ?? 0;
    stepEvents.current = [];
  }, []);

  const start = useCallback(
    (sequence: GestureSequence) => {
      // A running recording needs one continuous engine, like replay.
      if (!recordingRef.current) engine.current.reset();
      latest.current.lastGesture = null;
      steps.current = [];
      recordedSequence.current = sequence.name;
      startStep();
      setRun({
        sequence,
        step: 0,
        received: [],
        passed: false,
        results: [],
        finished: false,
      });
    },
    [setRun, startStep],
  );

  const stopRecording = useCallback(() => {
    recordingRef.current = false;
    setRecording(false);
    setRecorded({
      sequence: recordedSequence.current,
      platform: Platform.OS === 'ios' ? 'ios' : 'android',
      recordedAt: new Date().toISOString(),
      config: gestureConfig,
      steps: steps.current,
      samples: samples.current,
    });
  }, []);

  const startRecording = useCallback(() => {
    samples.current = [];
    steps.current = [];
    engine.current.reset();
    if (runRef.current) {
      // Restart the current step so its times fall inside the recording.
      startStep();
      runRef.current = { ...runRef.current, received: [], passed: false };
      setRunState(runRef.current);
    }
    recordedSequence.current = runRef.current?.sequence.name ?? 'Raw';
    setRecorded(null);
    recordingRef.current = true;
    setRecording(true);
  }, [startStep]);

  const toggleRecording = useCallback(() => {
    if (recordingRef.current) stopRecording();
    else startRecording();
  }, [startRecording, stopRecording]);

  // Next / Finish tap.
  const next = useCallback(() => {
    const r = runRef.current;
    if (!r || r.finished) return;
    const expected = r.sequence.gestures[r.step];
    const passed = isPassed(expected, r.received);
    const endT = latest.current.sample?.t ?? stepStartT.current;
    if (recordingRef.current) {
      const first = stepEvents.current.find((e) => e.type === expected);
      steps.current.push({
        index: r.step,
        expected,
        received: stepEvents.current,
        passedAt: first?.t ?? null,
        startT: stepStartT.current,
        endT,
      });
    }
    const results = [
      ...r.results,
      { expected, received: r.received, passed } satisfies StepResult,
    ];
    if (r.step + 1 >= r.sequence.gestures.length) {
      setRun({ ...r, results, finished: true });
      if (recordingRef.current) stopRecording();
      return;
    }
    startStep();
    setRun({ ...r, step: r.step + 1, received: [], passed: false, results });
  }, [setRun, startStep, stopRecording]);

  const exitRun = useCallback(() => setRun(null), [setRun]);

  return {
    preview,
    run,
    recording,
    recorded,
    start,
    next,
    exitRun,
    toggleRecording,
  };
}
