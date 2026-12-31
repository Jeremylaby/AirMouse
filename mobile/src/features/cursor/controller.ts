import { FlickFilter } from '@/features/cursor/flick-filter';
import { PixelAccumulator } from '@/features/cursor/pixel-accumulator';
import type {
  Angles,
  CursorCommand,
  Pixels,
  Rates,
} from '@/features/cursor/types';
import { YawPitchAngles } from '@/features/cursor/yaw-pitch-angles';
import { cursorConfig, type CursorConfig } from '@/features/cursor/config';
import { swingLeftSign } from '@/features/gestures/signs';
import type { GestureEvent } from '@/features/gestures/types';
import { motionConfig } from '@/shared/motion/config';
import { dot, gravity, magnitude, rotationRate } from '@/shared/motion/physics';
import type { MotionSample } from '@/shared/motion/types';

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

// screen y grows down
function toPixels(angles: Angles, cfg: CursorConfig): Pixels {
  return {
    x: angles.yaw * cfg.sensitivity * (cfg.invertX ? -1 : 1),
    y: -angles.pitch * cfg.sensitivity * (cfg.invertY ? -1 : 1),
  };
}

export function createCursorController(
  config: CursorConfig = cursorConfig,
): CursorController {
  let cfg = config;
  let prevT: number | null = null;
  const angles = new YawPitchAngles(motionConfig.maxGapMs);
  const pixels = new PixelAccumulator();
  const flick = new FlickFilter(cfg);

  const clearMotion = (t: number, rates: Rates) => {
    angles.restart(t, rates);
    pixels.clear();
    flick.reset();
  };

  // The flick filter keeps tracking, so a flick that trips busy still has
  // its return swallowed after the freeze.
  const freeze = (t: number, rates: Rates | null) => {
    if (!rates) {
      clearMotion(t, still);
      return;
    }
    pixels.clear();
    const turned = angles.step(t, rates);
    if (cfg.flickFilter) flick.filter(t, rates, turned);
  };

  return {
    update(s, { gestures, busy }) {
      const rates = applyDeadzone(cursorRates(s), cfg.deadzone);
      const dt = prevT === null ? null : s.t - prevT;
      prevT = s.t;
      // flip up recenters; reset so turning the phone back does not move the cursor
      if (isRecenter(gestures)) {
        clearMotion(s.t, rates ?? still);
        return [{ type: 'center' }];
      }
      if (dt === 0) {
        angles.step(s.t, rates ?? still);
        return [];
      }
      if (busy && cfg.freezeWhenBusy) {
        freeze(s.t, rates);
        return [];
      }
      if (!rates) {
        angles.restart(s.t, still);
        flick.reset();
        return [];
      }
      const turned = angles.step(s.t, rates);
      const kept = cfg.flickFilter ? flick.filter(s.t, rates, turned) : turned;
      // after a gap the px already owed stay, they were measured before it
      if (dt === null || !isUsableDt(dt)) return [];
      pixels.add(toPixels(kept, cfg));
      pixels.smooth(cfg.smoothing ** (dt / smoothingRefMs));
      const move = pixels.take();
      return move.x === 0 && move.y === 0
        ? []
        : [{ type: 'move', dx: move.x, dy: move.y }];
    },
    setConfig(next) {
      // the filter was not fed while off, its history is stale
      if (!cfg.flickFilter && next.flickFilter) flick.reset();
      cfg = next;
      flick.setConfig(next);
    },
    reset() {
      prevT = null;
      angles.reset();
      pixels.clear();
      flick.reset();
    },
  };
}
