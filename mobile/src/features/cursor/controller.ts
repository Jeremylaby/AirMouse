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
    input: { gestures: GestureEvent[]; busy: boolean },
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

type Rates = { yaw: number; pitch: number };

const still: Rates = { yaw: 0, pitch: 0 };

// Axes come from gravity, not the phone frame, so they do not depend on the grip.
function cursorRates(s: MotionSample): Rates | null {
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
  const pitch = dot(omega, h) / Math.max(hLen, minHorizontal);

  const yaw = yawRightSign * dot(omega, down);
  if (!Number.isFinite(yaw) || !Number.isFinite(pitch)) return null;
  return { yaw, pitch: pitchUpSign * pitch };
}

// smoothing is per nominal interval, scaled by the real dt
const smoothingRefMs = gestureConfig.sensor.updateIntervalMs;

export function createCursorController(
  config: CursorConfig = cursorConfig,
): CursorController {
  let cfg = config;
  let prevT: number | null = null;
  let prevRates: Rates = still;
  let pendX = 0;
  let pendY = 0;
  let restX = 0;
  let restY = 0;

  const markSample = (t: number | null, rates: Rates) => {
    prevT = t;
    prevRates = rates;
  };
  const clearMotion = (t: number | null, rates: Rates) => {
    markSample(t, rates);
    pendX = pendY = restX = restY = 0;
  };

  const deadzone = (r: Rates | null): Rates | null => {
    if (!r) return null;
    const speed = Math.hypot(r.yaw, r.pitch);
    if (speed <= cfg.deadzone) return still;
    const k = (speed - cfg.deadzone) / speed;
    return { yaw: r.yaw * k, pitch: r.pitch * k };
  };

  return {
    update(s, { gestures, busy }) {
      const rates = deadzone(cursorRates(s));
      // flip up recenters; reset so turning the phone back does not move the cursor
      if (gestures.some((g) => g.type === 'flip' && g.direction === 'up')) {
        clearMotion(s.t, rates ?? still);
        return [{ type: 'center' }];
      }
      const dt = prevT === null ? NaN : s.t - prevT;
      if (dt === 0) return [];
      const usable = dt > 0 && dt <= gestureConfig.sensor.maxGapMs;
      if (busy && cfg.freezeWhenBusy) {
        clearMotion(s.t, rates ?? still);
        return [];
      }
      if (!usable || !rates) {
        // keep the px already owed, they were measured before the gap
        markSample(s.t, rates ?? still);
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
      const keep = cfg.smoothing ** (dt / smoothingRefMs);
      restX += pendX * (1 - keep);
      restY += pendY * (1 - keep);
      pendX *= keep;
      pendY *= keep;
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
      clearMotion(null, still);
    },
  };
}
