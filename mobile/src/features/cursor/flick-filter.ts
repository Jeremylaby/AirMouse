import type { CursorConfig } from '@/features/cursor/config';
import type { Angles, Rates } from '@/features/cursor/types';

type FlickConfig = Pick<
  CursorConfig,
  | 'flickMinSpeed'
  | 'flickMaxDeg'
  | 'flickMaxMs'
  | 'flickRestSpeed'
  | 'flickReturnRatio'
  | 'flickReturnTimeFactor'
  | 'flickPauseMs'
>;

// One move from rest (or a turn back) to the next rest or turn back.
type Stroke = {
  startT: number;
  angle: Angles;
  peakSpeed: number;
  canBeFlick: boolean;
};

type Suppression = {
  dir: Angles; // unit vector of the flick
  leftDeg: number; // return still to swallow
  untilT: number;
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

function startStroke(
  t: number,
  rates: Rates,
  turned: Angles,
  canBeFlick: boolean,
): State {
  return {
    kind: 'stroke',
    stroke: { startT: t, angle: turned, peakSpeed: length(rates), canBeFlick },
  };
}

// A fast short move is a flick, like lifting a mouse: the move back to where
// the hand started is swallowed, so the cursor stays where the flick left it.
export class FlickFilter {
  private state: State = { kind: 'rest' };

  constructor(private readonly config: FlickConfig) {}

  filter(t: number, rates: Rates, turned: Angles): Angles {
    if (this.state.kind === 'suppress')
      return this.suppress(t, rates, turned, this.state.suppression);
    if (this.state.kind === 'stroke')
      return this.track(t, rates, turned, this.state.stroke);
    return this.rest(t, rates, turned);
  }

  reset(): void {
    this.state = { kind: 'rest' };
  }

  private rest(t: number, rates: Rates, turned: Angles): Angles {
    if (length(rates) >= this.config.flickRestSpeed)
      this.state = startStroke(t, rates, turned, true);
    return turned;
  }

  private track(
    t: number,
    rates: Rates,
    turned: Angles,
    stroke: Stroke,
  ): Angles {
    const speed = length(rates);
    const stopped = speed < this.config.flickRestSpeed;
    const turnedBack = dot(rates, stroke.angle) < 0;
    if (!stopped && !turnedBack) {
      stroke.angle = {
        yaw: stroke.angle.yaw + turned.yaw,
        pitch: stroke.angle.pitch + turned.pitch,
      };
      stroke.peakSpeed = Math.max(stroke.peakSpeed, speed);
      return turned;
    }
    if (this.isFlick(t, stroke)) {
      const suppression = this.suppressionAfter(t, stroke);
      this.state = { kind: 'suppress', suppression };
      return this.suppress(t, rates, turned, suppression);
    }
    this.state = { kind: 'rest' };
    return this.rest(t, rates, turned);
  }

  private isFlick(t: number, stroke: Stroke): boolean {
    const c = this.config;
    const deg = length(stroke.angle);
    return (
      stroke.canBeFlick &&
      deg > 0 &&
      deg <= c.flickMaxDeg &&
      stroke.peakSpeed >= c.flickMinSpeed &&
      t - stroke.startT <= c.flickMaxMs
    );
  }

  private suppressionAfter(t: number, stroke: Stroke): Suppression {
    const deg = length(stroke.angle);
    return {
      dir: { yaw: stroke.angle.yaw / deg, pitch: stroke.angle.pitch / deg },
      leftDeg: deg * this.config.flickReturnRatio,
      untilT: t + (t - stroke.startT) * this.config.flickReturnTimeFactor,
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
    if (length(rates) < c.flickRestSpeed) s.calmSince ??= t;
    else s.calmSince = null;
    const paused = s.calmSince !== null && t - s.calmSince >= c.flickPauseMs;
    const forward = dot(rates, s.dir) >= c.flickRestSpeed;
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
    return {
      yaw: turned.yaw + swallowed * s.dir.yaw,
      pitch: turned.pitch + swallowed * s.dir.pitch,
    };
  }
}
