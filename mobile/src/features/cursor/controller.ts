import type { CursorCommand } from '@/features/cursor/commands';
import { cursorConfig, type CursorConfig } from '@/features/cursor/config';
import { cursorRates } from '@/features/cursor/rates';
import { gestureConfig } from '@/features/gestures/config';
import type { GestureEvent } from '@/features/gestures/types';
import type { MotionSample } from '@/features/motion/types';

// Turns the motion stream into cursor commands. Yaw -> dx, pitch -> dy.
// Flip up is the calibration gesture and gives { type: 'center' }: it fires
// once the phone is back face up, so the turn back does not move the cursor.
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

const still: Rates = { yaw: 0, pitch: 0 };

// Smoothing is defined per nominal sample interval and scaled by the real
// dt, so the lag does not depend on the sample rate. 1 would never move.
const smoothingRefMs = gestureConfig.sensor.updateIntervalMs;
const maxSmoothing = 0.99;

// Config comes from UI fields: a non-finite number falls back to the
// default, the rest is clamped to a usable range.
function sanitize(c: CursorConfig): CursorConfig {
  const num = (v: number, fallback: number, min: number, max = Infinity) =>
    Number.isFinite(v) ? Math.min(Math.max(v, min), max) : fallback;
  return {
    ...c,
    sensitivity: num(c.sensitivity, cursorConfig.sensitivity, 0),
    deadzone: num(c.deadzone, cursorConfig.deadzone, 0),
    smoothing: num(c.smoothing, cursorConfig.smoothing, 0, maxSmoothing),
  };
}

// Per sample: rates (rates.ts) -> radial deadzone -> trapezoid integration
// over dt -> px -> exponential smoothing -> sub-pixel remainder.
// Smoothing eases out the px still owed (pending), so once the phone stops
// the cursor ends exactly at angle × sensitivity.
// Not RateIntegrator: smoothing needs dt too, so the same gap rule is
// applied here once for both axes. A duplicate timestamp is ignored. A
// restart (first sample, gap > maxGapMs, backward timestamp, unusable
// sample, freeze, center) integrates nothing and drops pending px, so
// nothing from before it reaches the cursor.
export function createCursorController(
  config: CursorConfig = cursorConfig,
): CursorController {
  let cfg = sanitize(config);
  let prevT: number | null = null;
  let prevRates: Rates = still;
  let pendX = 0; // px owed, released by smoothing
  let pendY = 0;
  let restX = 0; // sub-pixel part not emitted yet
  let restY = 0;

  const restart = (t: number | null, rates: Rates) => {
    prevT = t;
    prevRates = rates;
    pendX = pendY = restX = restY = 0;
  };

  const deadzone = (r: Rates | null): Rates | null =>
    r && Math.hypot(r.yaw, r.pitch) < cfg.deadzone ? still : r;

  return {
    update(s, gestures, busy) {
      const rates = deadzone(cursorRates(s));
      if (gestures.some((g) => g.type === 'flip' && g.direction === 'up')) {
        restart(s.t, rates ?? still);
        return [{ type: 'center' }];
      }
      const dt = prevT === null ? NaN : s.t - prevT;
      if (dt === 0) return []; // duplicate sample
      const usable = dt > 0 && dt <= gestureConfig.sensor.maxGapMs; // NaN: no
      if (!usable || !rates || (busy && cfg.freezeWhenBusy)) {
        restart(s.t, rates ?? still);
        return [];
      }
      const sec = dt / 1000;
      const yawDeg = ((prevRates.yaw + rates.yaw) / 2) * sec;
      const pitchDeg = ((prevRates.pitch + rates.pitch) / 2) * sec;
      prevT = s.t;
      prevRates = rates;

      // Screen y grows downward, so pitch up is negative dy.
      pendX += yawDeg * cfg.sensitivity * (cfg.invertX ? -1 : 1);
      pendY -= pitchDeg * cfg.sensitivity * (cfg.invertY ? -1 : 1);
      const release = 1 - cfg.smoothing ** (dt / smoothingRefMs);
      restX += pendX * release;
      restY += pendY * release;
      pendX -= pendX * release;
      pendY -= pendY * release;
      if (!Number.isFinite(restX + restY + pendX + pendY)) {
        restart(s.t, still); // overflow: never keep a non-finite remainder
        return [];
      }
      const dx = Math.round(restX) || 0; // || 0 turns -0 into 0
      const dy = Math.round(restY) || 0;
      restX -= dx;
      restY -= dy;
      return dx === 0 && dy === 0 ? [] : [{ type: 'move', dx, dy }];
    },
    setConfig(next) {
      cfg = sanitize(next);
    },
    reset() {
      restart(null, still);
    },
  };
}
