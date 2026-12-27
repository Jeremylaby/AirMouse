import { useCallback, useEffect, useRef, useState } from 'react';
import { Animated } from 'react-native';

import {
  addToLog,
  formatEntry,
  type LogEntry,
} from '@/features/test-screens/cursor-test/command-log';
import { simScreen } from '@/features/test-screens/cursor-test/sim-screen-size';
import type { CursorCommand } from '@/features/cursor/types';
import { cursorConfig, type CursorConfig } from '@/features/cursor/config';
import { createCursorController } from '@/features/cursor/controller';
import type { Preview } from '@/features/test-screens/components/live-preview';
import { gestureConfig } from '@/features/gestures/config';
import { createGestureEngine } from '@/features/gestures/engine';
import { motionConfig } from '@/features/motion/config';
import { subscribeMotion } from '@/features/motion/device-motion';

const STATUS_INTERVAL_MS = 100;
const clamp = (v: number, max: number) => Math.min(max, Math.max(0, v));

export function useCursorTest() {
  const [engine] = useState(() => createGestureEngine(gestureConfig));
  const [controller] = useState(() => createCursorController(cursorConfig));
  // desktop px in a ref, not state: samples arrive at ~100 Hz
  const pos = useRef({ x: simScreen.width / 2, y: simScreen.height / 2 });
  const [x] = useState(() => new Animated.Value(0.5));
  const [y] = useState(() => new Animated.Value(0.5));
  const log = useRef<LogEntry[]>([]);
  const mergeMoves = useRef(false);
  const latest = useRef<Omit<Preview, 'pose'>>({
    sample: null,
    raw: null,
    dtMs: 0,
    lastGesture: null,
  });

  const [config, setConfigState] = useState<CursorConfig>(cursorConfig);
  const [busy, setBusy] = useState(false);
  const [commands, setCommands] = useState<string[]>([]);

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
      log.current = addToLog(log.current, c, mergeMoves.current);
      mergeMoves.current = true;
    },
    [x, y],
  );

  useEffect(() => {
    const unsubscribe = subscribeMotion(
      motionConfig.updateIntervalMs,
      (sample, raw) => {
        const l = latest.current;
        const dt = l.sample ? sample.t - l.sample.t : 0;
        if (dt > 0) l.dtMs = l.dtMs === 0 ? dt : l.dtMs * 0.95 + dt * 0.05;
        l.sample = sample;
        l.raw = raw;
        const events = engine.update(sample);
        for (const e of events) l.lastGesture = e;
        const cursorCommands = controller.update(sample, {
          gestures: events,
          busy: engine.isBusy(),
        });
        for (const c of cursorCommands) apply(c);
      },
    );
    const timer = setInterval(() => {
      setBusy(engine.isBusy());
      setCommands(log.current.map(formatEntry));
      mergeMoves.current = false;
    }, STATUS_INTERVAL_MS);
    return () => {
      unsubscribe();
      clearInterval(timer);
    };
  }, [apply, controller, engine]);

  const readPreview = useCallback(
    (): Preview => ({ ...latest.current, pose: engine.pose() }),
    [engine],
  );

  const setConfig = useCallback(
    (c: CursorConfig) => {
      setConfigState(c);
      controller.setConfig(c);
    },
    [controller],
  );

  const resetConfig = useCallback(() => setConfig(cursorConfig), [setConfig]);

  const center = useCallback(() => {
    controller.reset();
    apply({ type: 'center' });
  }, [apply, controller]);

  return {
    x,
    y,
    readPreview,
    busy,
    commands,
    config,
    setConfig,
    resetConfig,
    center,
  };
}
