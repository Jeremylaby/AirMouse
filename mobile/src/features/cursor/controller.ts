import { PixelAccumulator } from '@/features/cursor/pixel-accumulator';
import type { CursorCommand, Pixels } from '@/features/cursor/types';
import { cursorConfig, type CursorConfig } from '@/features/cursor/config';
import { swingLeftSign } from '@/features/gestures/signs';
import type { GestureEvent } from '@/features/gestures/types';
import { motionConfig } from '@/features/motion/config';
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
const smoothingRefMs = motionConfig.updateIntervalMs;

function applyDeadzone(r: Rates | null, deadzone: number): Rates | null {
  if (!r) return null;
  const speed = Math.hypot(r.yaw, r.pitch);
  if (speed <= deadzone) return still;
  const k = (speed - deadzone) / speed;
  return { yaw: r.yaw * k, pitch: r.pitch * k };
}

function isRecenter(gestures: GestureEvent[]) {
  return gestures.some((g) => g.type === 'flip' && g.direction === 'up');
}

function isUsableDt(dt: number) {
  return dt > 0 && dt <= motionConfig.maxGapMs;
}

// trapezoid rule, degrees turned since the previous sample
function angleStep(prev: Rates, rates: Rates, dtMs: number): Rates {
  const sec = dtMs / 1000;
  return {
    yaw: ((prev.yaw + rates.yaw) / 2) * sec,
    pitch: ((prev.pitch + rates.pitch) / 2) * sec,
  };
}

// screen y grows down
function toPixels(angle: Rates, cfg: CursorConfig): Pixels {
  return {
    x: angle.yaw * cfg.sensitivity * (cfg.invertX ? -1 : 1),
    y: -angle.pitch * cfg.sensitivity * (cfg.invertY ? -1 : 1),
  };
}

export function createCursorController(
  config: CursorConfig = cursorConfig,
): CursorController {
  let cfg = config;
  let prevT: number | null = null;
  let prevRates: Rates = still;
  const pixels = new PixelAccumulator();

  const markSample = (t: number | null, rates: Rates) => {
    prevT = t;
    prevRates = rates;
  };
  const clearMotion = (t: number | null, rates: Rates) => {
    markSample(t, rates);
    pixels.clear();
  };

  return {
    update(s, { gestures, busy }) {
      const rates = applyDeadzone(cursorRates(s), cfg.deadzone);
      // flip up recenters; reset so turning the phone back does not move the cursor
      if (isRecenter(gestures)) {
        clearMotion(s.t, rates ?? still);
        return [{ type: 'center' }];
      }
      if (prevT === null) {
        markSample(s.t, rates ?? still);
        return [];
      }
      const dt = s.t - prevT;
      if (dt === 0) return [];
      if (busy && cfg.freezeWhenBusy) {
        clearMotion(s.t, rates ?? still);
        return [];
      }
      if (!rates || !isUsableDt(dt)) {
        // keep the px already owed, they were measured before the gap
        markSample(s.t, rates ?? still);
        return [];
      }
      const angle = angleStep(prevRates, rates, dt);
      markSample(s.t, rates);
      pixels.add(toPixels(angle, cfg));
      pixels.smooth(cfg.smoothing ** (dt / smoothingRefMs));
      const move = pixels.take();
      return move.x === 0 && move.y === 0
        ? []
        : [{ type: 'move', dx: move.x, dy: move.y }];
    },
    setConfig(next) {
      cfg = next;
    },
    reset() {
      clearMotion(null, still);
    },
  };
}
