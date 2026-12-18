import type { DeviceMotionMeasurement } from 'expo-sensors';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Animated } from 'react-native';

import type { CursorCommand } from '@/features/cursor/commands';
import {
  cursorConfig,
  simScreen,
  type CursorConfig,
} from '@/features/cursor/config';
import { createCursorController } from '@/features/cursor/controller';
import type { Preview } from '@/features/gesture-test/useGestureTest';
import { gestureConfig } from '@/features/gestures/config';
import { createGestureEngine } from '@/features/gestures/engine';
import type { GestureType } from '@/features/gestures/types';
import { subscribeMotion } from '@/features/motion/deviceMotion';
import type { MotionSample } from '@/features/motion/types';

const PREVIEW_INTERVAL_MS = 100;
const LOG_SIZE = 5;

const formatCommand = (c: CursorCommand) =>
  c.type === 'move'
    ? `move dx=${c.dx.toFixed(1)} dy=${c.dy.toFixed(1)}`
    : 'center';

const clamp = (v: number, max: number) => Math.min(max, Math.max(0, v));

export function useCursorTest() {
  const engine = useRef(createGestureEngine(gestureConfig));
  const controller = useRef(createCursorController(cursorConfig));
  // Cursor in desktop px, start at center. Drawn through x/y in 0..1.
  // Samples arrive at ~100 Hz, so nothing here goes through React state.
  const pos = useRef({ x: simScreen.width / 2, y: simScreen.height / 2 });
  const [x] = useState(() => new Animated.Value(0.5));
  const [y] = useState(() => new Animated.Value(0.5));
  const log = useRef<string[]>([]);
  const latest = useRef<{
    sample: MotionSample | null;
    raw: DeviceMotionMeasurement | null;
    dtMs: number;
    lastGesture: GestureType | null;
  }>({ sample: null, raw: null, dtMs: 0, lastGesture: null });

  const [config, setConfigState] = useState<CursorConfig>(cursorConfig);
  const [busy, setBusy] = useState(false);
  const [commands, setCommands] = useState<string[]>([]);
  const [preview, setPreview] = useState<Preview>({
    pose: 'between',
    lastGesture: null,
    sample: null,
    raw: null,
    dtMs: 0,
  });

  const apply = useCallback(
    (c: CursorCommand) => {
      const p = pos.current;
      if (c.type === 'center') {
        p.x = simScreen.width / 2;
        p.y = simScreen.height / 2;
      } else {
        p.x = clamp(p.x + c.dx, simScreen.width);
        p.y = clamp(p.y + c.dy, simScreen.height);
      }
      x.setValue(p.x / simScreen.width);
      y.setValue(p.y / simScreen.height);
      log.current = [formatCommand(c), ...log.current].slice(0, LOG_SIZE);
    },
    [x, y],
  );

  useEffect(() => {
    const eng = engine.current;
    const ctrl = controller.current;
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
        const events = eng.update(sample);
        for (const e of events) l.lastGesture = e.type;
        for (const c of ctrl.update(sample, events, eng.isBusy())) apply(c);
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
      setBusy(eng.isBusy());
      setCommands(log.current);
    }, PREVIEW_INTERVAL_MS);
    return () => {
      unsubscribe();
      clearInterval(timer);
    };
  }, [apply]);

  const setConfig = useCallback((c: CursorConfig) => {
    setConfigState(c);
    controller.current.setConfig(c);
  }, []);

  const resetConfig = useCallback(() => setConfig(cursorConfig), [setConfig]);

  const center = useCallback(() => apply({ type: 'center' }), [apply]);

  return {
    x,
    y,
    preview,
    busy,
    commands,
    config,
    setConfig,
    resetConfig,
    center,
  };
}
