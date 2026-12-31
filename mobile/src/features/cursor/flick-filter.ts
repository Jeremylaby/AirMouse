import type { CursorConfig } from '@/features/cursor/config';
import type { Angles, Rates } from '@/features/cursor/types';

type FlickConfig = Pick<
  CursorConfig,
  | 'flickMinSpeed'
  | 'flickMaxDeg'
  | 'flickMaxMs'
  | 'flickRestSpeed'
  | 'flickCalmMs'
  | 'flickCalmDeg'
  | 'flickReturnRatio'
  | 'flickReturnTimeFactor'
  | 'flickPauseMs'
>;

// ms below rest speed before a stroke counts as stopped, so a short dip
// in the middle of a move does not split it in two
const stopGraceMs = 30;

// One move from rest (or a turn back) to the next rest or turn back.
type Stroke = {
  startT: number;
  angle: Angles;
  peakSpeed: number;
  canBeFlick: boolean;
  slowSince: number | null;
};

type Suppression = {
  dir: Angles; // unit vector of the flick
  leftDeg: number; // return still to swallow
  durationMs: number; // of the flick
  untilT: number;
  returning: boolean;
  calmSince: number | null;
};

type State =
  | { kind: 'rest' }
  | { kind: 'stroke'; stroke: Stroke }
  | { kind: 'suppress'; suppression: Suppression };

function dot(a: Angles | Rates, b: Angles): number {
  return a.yaw * b.yaw + a.pitch * b.pitch;
}

function length(a: Angles | Rates): number {
  return Math.hypot(a.yaw, a.pitch);
}

function scale(a: Angles, k: number): Angles {
  return { yaw: a.yaw * k, pitch: a.pitch * k };
}

function startStroke(
  t: number,
  rates: Rates,
  turned: Angles,
  canBeFlick: boolean,
): State {
  return {
    kind: 'stroke',
    stroke: {
      startT: t,
      angle: turned,
      peakSpeed: length(rates),
      canBeFlick,
      slowSince: null,
    },
  };
}

// An arc-shaped return also turns sideways. While it is mostly a move back,
// the sideways part is swallowed in the same share.
function withoutReturn(
  turned: Angles,
  dir: Angles,
  back: number,
  swallowed: number,
): Angles {
  const sideways = length({
    yaw: turned.yaw + back * dir.yaw,
    pitch: turned.pitch + back * dir.pitch,
  });
  if (back >= sideways) return scale(turned, 1 - swallowed / back);
  return {
    yaw: turned.yaw + swallowed * dir.yaw,
    pitch: turned.pitch + swallowed * dir.pitch,
  };
}

// A fast short move from calm is a flick, like lifting a mouse: the move back
// to where the hand started is swallowed, so the cursor stays where it went.
export class FlickFilter {
  private state: State = { kind: 'rest' };
  private recent: { t: number; deg: number }[] = [];
  private trackedSince: number | null = null;

  constructor(private config: FlickConfig) {}

  setConfig(config: FlickConfig): void {
    this.config = config;
  }

  filter(t: number, rates: Rates, turned: Angles): Angles {
    const kept = this.step(t, rates, turned);
    // a swallowed return counts as calm, so flicks can follow each other
    this.remember(t, kept);
    return kept;
  }

  reset(): void {
    this.state = { kind: 'rest' };
    this.recent = [];
    this.trackedSince = null;
  }

  private step(t: number, rates: Rates, turned: Angles): Angles {
    if (this.state.kind === 'suppress')
      return this.suppress(t, rates, turned, this.state.suppression);
    if (this.state.kind === 'stroke')
      return this.track(t, rates, turned, this.state.stroke);
    return this.rest(t, rates, turned);
  }

  private remember(t: number, kept: Angles): void {
    this.trackedSince ??= t;
    this.recent.push({ t, deg: length(kept) });
    while (
      this.recent.length > 0 &&
      this.recent[0].t <= t - this.config.flickCalmMs
    )
      this.recent.shift();
  }

  // calm: the cursor turned less than flickCalmDeg over the last flickCalmMs
  private isCalm(t: number): boolean {
    const c = this.config;
    if (this.trackedSince === null || t - this.trackedSince < c.flickCalmMs)
      return false;
    const deg = this.recent
      .filter((r) => r.t > t - c.flickCalmMs)
      .reduce((sum, r) => sum + r.deg, 0);
    return deg < c.flickCalmDeg;
  }

  private rest(t: number, rates: Rates, turned: Angles): Angles {
    if (length(rates) >= this.config.flickRestSpeed)
      this.state = startStroke(t, rates, turned, this.isCalm(t));
    return turned;
  }

  private track(
    t: number,
    rates: Rates,
    turned: Angles,
    stroke: Stroke,
  ): Angles {
    const speed = length(rates);
    const slow = speed < this.config.flickRestSpeed;
    const turnedBack = !slow && dot(rates, stroke.angle) < 0;
    const endT = stroke.slowSince ?? t;
    stroke.slowSince = slow ? endT : null;
    const stopped = slow && t - endT >= stopGraceMs;
    if (!stopped && !turnedBack) {
      stroke.angle = {
        yaw: stroke.angle.yaw + turned.yaw,
        pitch: stroke.angle.pitch + turned.pitch,
      };
      stroke.peakSpeed = Math.max(stroke.peakSpeed, speed);
      return turned;
    }
    if (this.isFlick(endT, stroke)) {
      const suppression = this.suppressionAfter(t, endT, stroke);
      this.state = { kind: 'suppress', suppression };
      return this.suppress(t, rates, turned, suppression);
    }
    this.state = { kind: 'rest' };
    return this.rest(t, rates, turned);
  }

  private isFlick(endT: number, stroke: Stroke): boolean {
    const c = this.config;
    const deg = length(stroke.angle);
    return (
      stroke.canBeFlick &&
      deg > 0 &&
      deg <= c.flickMaxDeg &&
      stroke.peakSpeed >= c.flickMinSpeed &&
      endT - stroke.startT <= c.flickMaxMs
    );
  }

  private suppressionAfter(t: number, endT: number, stroke: Stroke) {
    const deg = length(stroke.angle);
    const durationMs = endT - stroke.startT;
    return {
      dir: scale(stroke.angle, 1 / deg),
      leftDeg: deg * this.config.flickReturnRatio,
      durationMs,
      // until the return starts this limits a hold at the far end
      untilT: t + durationMs * this.config.flickReturnTimeFactor,
      returning: false,
      calmSince: null,
    };
  }

  private suppress(
    t: number,
    rates: Rates,
    turned: Angles,
    s: Suppression,
  ): Angles {
    const c = this.config;
    const backSpeed = -dot(rates, s.dir);
    if (!s.returning && backSpeed >= c.flickRestSpeed) {
      s.returning = true;
      s.untilT = t + s.durationMs * c.flickReturnTimeFactor;
    }
    if (s.returning && length(rates) < c.flickRestSpeed) s.calmSince ??= t;
    else s.calmSince = null;
    const paused = s.calmSince !== null && t - s.calmSince >= c.flickPauseMs;
    const forward = -backSpeed >= c.flickRestSpeed;
    if (paused || forward || t > s.untilT) {
      this.state = { kind: 'rest' };
      return this.rest(t, rates, turned);
    }

    const back = -dot(turned, s.dir);
    if (back <= 0) return turned;
    const swallowed = Math.min(back, s.leftDeg);
    s.leftDeg -= swallowed;
    // past the start the hand points again, but this stroke is no flick
    if (s.leftDeg <= 0) this.state = startStroke(t, rates, turned, false);
    return withoutReturn(turned, s.dir, back, swallowed);
  }
}
