import type { CursorCommand } from '@/features/cursor/commands';
import { cursorConfig, type CursorConfig } from '@/features/cursor/config';
import { cursorRates } from '@/features/cursor/rates';
import { gestureConfig } from '@/features/gestures/config';
import type { GestureEvent } from '@/features/gestures/types';
import type { MotionSample } from '@/features/motion/types';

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

// smoothing is per nominal interval, scaled by the real dt
const smoothingRefMs = gestureConfig.sensor.updateIntervalMs;
const maxSmoothing = 0.99;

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

export function createCursorController(
  config: CursorConfig = cursorConfig,
): CursorController {
  let cfg = sanitize(config);
  let prevT: number | null = null;
  let prevRates: Rates = still;
  let pendX = 0;
  let pendY = 0;
  let restX = 0;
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
      // on flip up, so turning the phone back does not move the cursor
      if (gestures.some((g) => g.type === 'flip' && g.direction === 'up')) {
        restart(s.t, rates ?? still);
        return [{ type: 'center' }];
      }
      const dt = prevT === null ? NaN : s.t - prevT;
      if (dt === 0) return [];
      const usable = dt > 0 && dt <= gestureConfig.sensor.maxGapMs;
      if (!usable || !rates || (busy && cfg.freezeWhenBusy)) {
        restart(s.t, rates ?? still);
        return [];
      }
      const sec = dt / 1000;
      const yawDeg = ((prevRates.yaw + rates.yaw) / 2) * sec;
      const pitchDeg = ((prevRates.pitch + rates.pitch) / 2) * sec;
      prevT = s.t;
      prevRates = rates;

      // screen y grows down
      pendX += yawDeg * cfg.sensitivity * (cfg.invertX ? -1 : 1);
      pendY -= pitchDeg * cfg.sensitivity * (cfg.invertY ? -1 : 1);
      const release = 1 - cfg.smoothing ** (dt / smoothingRefMs);
      restX += pendX * release;
      restY += pendY * release;
      pendX -= pendX * release;
      pendY -= pendY * release;
      if (!Number.isFinite(restX + restY + pendX + pendY)) {
        restart(s.t, still);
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
