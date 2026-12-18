import type { GestureConfig } from '@/features/gestures/config';
import { poseAxes } from '@/features/gestures/signs';
import {
  gravity,
  length,
  type MotionSample,
  type Pose,
  type Vec3,
} from '@/features/motion/types';

type Face = Exclude<Pose, 'between'>;

const faces = Object.keys(poseAxes) as Face[];
const cosDeg = (deg: number) => Math.cos((deg * Math.PI) / 180);

// Pose from gravity (formulas 1-3). Enter a pose when its axis is within
// enterMaxDeg (bottomDown: bottomDownEnterMaxDeg) for holdMs, leave it
// (to 'between') only when it tilts past exitMaxDeg.
export class PoseTracker {
  private current: Pose = 'between';
  private candidate: Face | null = null;
  private candidateSince = 0;

  constructor(private readonly config: GestureConfig['pose']) {}

  update(s: MotionSample): Pose {
    const g = gravity(s);
    const mag = length(g);
    if (mag === 0) return this.current;

    if (this.current !== 'between') {
      if (component(this.current, g) >= mag * cosDeg(this.config.exitMaxDeg))
        return this.current;
      this.current = 'between';
    }

    const face = this.dominant(g, mag);
    if (face === null) {
      this.candidate = null;
    } else if (face !== this.candidate) {
      this.candidate = face;
      this.candidateSince = s.t;
    } else if (s.t - this.candidateSince >= this.config.holdMs) {
      this.current = face;
      this.candidate = null;
    }
    return this.current;
  }

  pose(): Pose {
    return this.current;
  }

  reset(): void {
    this.current = 'between';
    this.candidate = null;
  }

  // Face whose axis is within its enter tolerance, or null.
  private dominant(g: Vec3, mag: number): Face | null {
    let best: Face | null = null;
    for (const f of faces)
      if (best === null || component(f, g) > component(best, g)) best = f;
    if (best === null) return null;
    const maxDeg =
      best === 'bottomDown'
        ? this.config.bottomDownEnterMaxDeg
        : this.config.enterMaxDeg;
    return component(best, g) >= mag * cosDeg(maxDeg) ? best : null;
  }
}

function component(face: Face, g: Vec3): number {
  const { axis, sign } = poseAxes[face];
  return sign * g[axis];
}
