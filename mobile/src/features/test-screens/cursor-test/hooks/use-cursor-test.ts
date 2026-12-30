import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { Animated } from 'react-native';

import {
  addToLog,
  formatEntry,
  type LogEntry,
} from '@/features/test-screens/cursor-test/command-log';
import { simScreen } from '@/features/test-screens/cursor-test/sim-screen-size';
import { useMotionSession } from '@/features/test-screens/hooks/use-motion-session';
import type { CursorCommand } from '@/features/cursor/types';
import { cursorConfig, type CursorConfig } from '@/features/cursor/config';
import { createCursorController } from '@/features/cursor/controller';
import type { GestureEvent } from '@/features/gestures/types';
import type { MotionSample } from '@/shared/motion/types';

const STATUS_INTERVAL_MS = 100;
const clamp = (v: number, max: number) => Math.min(max, Math.max(0, v));

export function useCursorTest() {
  const [controller] = useState(() => createCursorController(cursorConfig));
  // desktop px in a ref, not state: samples arrive at ~100 Hz
  const pos = useRef({ x: simScreen.width / 2, y: simScreen.height / 2 });
  const [x] = useState(() => new Animated.Value(0.5));
  const [y] = useState(() => new Animated.Value(0.5));
  const log = useRef<LogEntry[]>([]);
  const mergeMoves = useRef(false);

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

  const handleSample = useCallback(
    (sample: MotionSample, gestures: GestureEvent[], engineBusy: boolean) => {
      const cursorCommands = controller.update(sample, {
        gestures,
        busy: engineBusy,
      });
      for (const c of cursorCommands) apply(c);
    },
    [apply, controller],
  );

  const { isBusy, readPreview } = useMotionSession(handleSample);

  useFocusEffect(
    useCallback(() => {
      const timer = setInterval(() => {
        setBusy(isBusy());
        setCommands(log.current.map(formatEntry));
        mergeMoves.current = false;
      }, STATUS_INTERVAL_MS);
      return () => clearInterval(timer);
    }, [isBusy]),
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
