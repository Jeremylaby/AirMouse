import type { CursorCommand } from '@/features/cursor/commands';
import { cursorConfig, type CursorConfig } from '@/features/cursor/config';
import { gestureConfig } from '@/features/gestures/config';
import { swingLeftSign } from '@/features/gestures/signs';
import type { GestureEvent } from '@/features/gestures/types';
import {
  dot,
  gravity,
  magnitude,
  rotationRate,
} from '@/features/motion/physics';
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

// same rotation as swing
const yawRightSign: 1 | -1 = swingLeftSign === 1 ? -1 : 1;
const pitchUpSign: 1 | -1 = 1;

// pitch fades out when the phone is rolled more than ~60°
const minHorizontal = 0.5;

// m/s², below this the vertical is unknown
const minGravity = 1;

// Axes come from gravity, not the phone frame, so they do not depend on the grip.
function cursorRates(s: MotionSample): { yaw: number; pitch: number } | null {
  const g = gravity(s);
  const gMag = magnitude(g);
  if (!(gMag >= minGravity)) return null; // also catches NaN
  const down = { x: g.x / gMag, y: g.y / gMag, z: g.z / gMag };
  const omega = rotationRate(s);

  // h = X - (X·down)·down with X = (1, 0, 0).
  const h = {
    x: 1 - down.x * down.x,
    y: -down.x * down.y,
    z: -down.x * down.z,
  };
  const hLen = magnitude(h);
  const pitch = hLen > 0 ? dot(omega, h) / Math.max(hLen, minHorizontal) : 0;

  const yaw = yawRightSign * dot(omega, down);
  if (!Number.isFinite(yaw) || !Number.isFinite(pitch)) return null;
  return { yaw, pitch: pitchUpSign * pitch };
}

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

  const resume = (t: number | null, rates: Rates) => {
    prevT = t;
    prevRates = rates;
  };
  const restart = (t: number | null, rates: Rates) => {
    resume(t, rates);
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
      if (busy && cfg.freezeWhenBusy) {
        restart(s.t, rates ?? still);
        return [];
      }
      if (!usable || !rates) {
        // keep the px already owed, they were measured before the gap
        resume(s.t, rates ?? still);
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
