import type { CursorCommand } from '@/features/cursor/commands';
import { cursorConfig, type CursorConfig } from '@/features/cursor/config';
import { cursorRates } from '@/features/cursor/rates';
import { gestureConfig } from '@/features/gestures/config';
import type { GestureEvent } from '@/features/gestures/types';
import type { MotionSample } from '@/features/motion/types';

// Turns the motion stream into cursor commands. Yaw -> dx, pitch -> dy.
// flipDown is the calibration gesture and gives { type: 'center' }.
export type CursorController = {
  update(
    s: MotionSample,
    gestures: GestureEvent[],
    busy: boolean,
  ): CursorCommand[];
  setConfig(config: CursorConfig): void;
  reset(): void;
};

type Rates = { yaw: number; pitch: number };

// Smoothing is defined per nominal sample interval and scaled by the real
// dt, so the lag does not depend on the sample rate. 1 would never move.
const smoothingRefMs = gestureConfig.sensor.updateIntervalMs;
const maxSmoothing = 0.99;

// Per sample: rates (rates.ts) -> radial deadzone -> exponential smoothing
// -> trapezoid integration over dt -> px with a sub-pixel remainder.
// Not RateIntegrator: smoothing needs dt too, so the same gap rule is
// applied here once for both axes. A duplicate timestamp is ignored. A
// restart (first sample, gap > maxGapMs, backward timestamp, freeze,
// center) integrates nothing and starts the filter at the current rate,
// so nothing from before it reaches the cursor.
export function createCursorController(
  config: CursorConfig = cursorConfig,
): CursorController {
  let cfg = config;
  let prevT: number | null = null;
  let smooth: Rates = { yaw: 0, pitch: 0 };
  let restX = 0; // px not emitted yet
  let restY = 0;

  const restart = (t: number, rates: Rates) => {
    prevT = t;
    smooth = rates;
    restX = 0;
    restY = 0;
  };

  const deadzone = ({ yaw, pitch }: Rates): Rates =>
    Math.hypot(yaw, pitch) < cfg.deadzone
      ? { yaw: 0, pitch: 0 }
      : { yaw, pitch };

  return {
    update(s, gestures, busy) {
      const rates = deadzone(cursorRates(s));
      if (gestures.some((g) => g.type === 'flipDown')) {
        restart(s.t, rates);
        return [{ type: 'center' }];
      }
      const dt = prevT === null ? -1 : s.t - prevT;
      if (dt === 0) return []; // duplicate sample
      if (
        (busy && cfg.freezeWhenBusy) ||
        dt < 0 ||
        dt > gestureConfig.sensor.maxGapMs
      ) {
        restart(s.t, rates);
        return [];
      }
      prevT = s.t;

      const smoothing = Math.min(Math.max(cfg.smoothing, 0), maxSmoothing);
      const a = smoothing ** (dt / smoothingRefMs);
      const prev = smooth;
      smooth = {
        yaw: a * prev.yaw + (1 - a) * rates.yaw,
        pitch: a * prev.pitch + (1 - a) * rates.pitch,
      };
      const sec = dt / 1000;
      const yawDeg = ((prev.yaw + smooth.yaw) / 2) * sec;
      const pitchDeg = ((prev.pitch + smooth.pitch) / 2) * sec;

      // Screen y grows downward, so pitch up is negative dy.
      restX += yawDeg * cfg.sensitivity * (cfg.invertX ? -1 : 1);
      restY -= pitchDeg * cfg.sensitivity * (cfg.invertY ? -1 : 1);
      const dx = Math.round(restX) || 0; // || 0 turns -0 into 0
      const dy = Math.round(restY) || 0;
      restX -= dx;
      restY -= dy;
      return dx === 0 && dy === 0 ? [] : [{ type: 'move', dx, dy }];
    },
    setConfig(next) {
      cfg = next;
    },
    reset() {
      prevT = null;
      smooth = { yaw: 0, pitch: 0 };
      restX = 0;
      restY = 0;
    },
  };
}
