import { gestureConfig, type GestureConfig } from '@/features/gestures/config';
import { PoseTracker } from '@/features/gestures/poseTracker';
import { poseAxes } from '@/features/gestures/signs';
import type { GestureRecognizer, GestureType } from '@/features/gestures/types';
import {
  dot,
  rotationRate,
  type MotionSample,
  type Pose,
  type Vec3,
} from '@/features/motion/types';

// Synthetic DeviceMotion streams for tests. Phone axes and signs follow
// gestures/signs.ts, so tests keep passing when a sign is flipped there.

const G = 9.81;
const deg = Math.PI / 180;

export const X: Vec3 = { x: 1, y: 0, z: 0 };
export const Y: Vec3 = { x: 0, y: 1, z: 0 };
export const Z: Vec3 = { x: 0, y: 0, z: 1 };

export function scale(v: Vec3, k: number): Vec3 {
  return { x: v.x * k, y: v.y * k, z: v.z * k };
}

function add(a: Vec3, b: Vec3): Vec3 {
  return { x: a.x + b.x, y: a.y + b.y, z: a.z + b.z };
}

function cross(a: Vec3, b: Vec3): Vec3 {
  return {
    x: a.y * b.z - a.z * b.y,
    y: a.z * b.x - a.x * b.z,
    z: a.x * b.y - a.y * b.x,
  };
}

// Rodrigues: rotate v around unit axis k by angle (deg).
function rotate(v: Vec3, k: Vec3, angle: number): Vec3 {
  const c = Math.cos(angle * deg);
  const s = Math.sin(angle * deg);
  return add(
    add(scale(v, c), scale(cross(k, v), s)),
    scale(k, dot(k, v) * (1 - c)),
  );
}

// Gravity in phone axes for a pose (direction from signs.ts).
export function poseGravity(pose: Exclude<Pose, 'between'>): Vec3 {
  const { axis, sign } = poseAxes[pose];
  return { x: 0, y: 0, z: 0, [axis]: sign * G };
}

// Unit vector along gravity, i.e. the vertical axis in phone coordinates.
export function up(pose: Exclude<Pose, 'between'>): Vec3 {
  return scale(poseGravity(pose), 1 / G);
}

// Inverse of rotationRate(): phone-axis rates → raw Expo fields.
export function toRotRate(w: Vec3): MotionSample['rotRate'] {
  return { alpha: w.x, beta: w.y, gamma: w.z };
}

export type StreamOptions = {
  dtMs?: number; // nominal sample interval
  jitterMs?: number; // ± random change of each interval
  duplicateEvery?: number; // every n-th sample is repeated with the same t
  tremor?: number; // random noise: m/s² and 10× in deg/s
  handAccel?: number; // slow hand acceleration, m/s² peak
  seed?: number;
};

const zero: Vec3 = { x: 0, y: 0, z: 0 };

// Builder for a continuous sample stream.
// Rotations are of the phone around a phone-fixed axis (right-hand rule),
// so gravity in phone axes turns the opposite way.
export class SampleStream {
  private t = 0;
  private g: Vec3;
  private count = 0;
  private readonly samples: MotionSample[] = [];
  private readonly opts: Required<StreamOptions>;

  constructor(
    start: Exclude<Pose, 'between'> | Vec3,
    opts: StreamOptions = {},
  ) {
    this.g = typeof start === 'string' ? poseGravity(start) : start;
    this.opts = {
      dtMs: 10,
      jitterMs: 0,
      duplicateEvery: 0,
      tremor: 0,
      handAccel: 0,
      seed: 1,
      ...opts,
    };
  }

  rest(ms: number): this {
    return this.segment(ms, () => ({ angle: 0, rate: 0 }), Z);
  }

  // Smooth rotation by `angle` deg in `ms` (sine velocity profile).
  rotate(axis: Vec3, angle: number, ms: number): this {
    const T = ms / 1000;
    return this.segment(
      ms,
      (tau) => ({
        angle: (angle * (1 - Math.cos((Math.PI * tau) / T))) / 2,
        rate: ((angle * Math.PI) / (2 * T)) * Math.sin((Math.PI * tau) / T),
      }),
      axis,
    );
  }

  // Back-and-forth rotation: amplitude deg, frequency Hz.
  wobble(axis: Vec3, amplitude: number, hz: number, ms: number): this {
    const w = 2 * Math.PI * hz;
    return this.segment(
      ms,
      (tau) => ({
        angle: amplitude * Math.sin(w * tau),
        rate: amplitude * w * Math.cos(w * tau),
      }),
      axis,
    );
  }

  // Linear acceleration dir·amp·sin(2π·hz·t), orientation unchanged.
  shake(dir: Vec3, amp: number, hz: number, ms: number): this {
    return this.segment(
      ms,
      () => ({ angle: 0, rate: 0 }),
      Z,
      (tau) => scale(dir, amp * Math.sin(2 * Math.PI * hz * tau)),
    );
  }

  build(): MotionSample[] {
    return this.samples;
  }

  // Current vertical (up) axis in phone coordinates.
  vertical(): Vec3 {
    return scale(this.g, 1 / Math.sqrt(dot(this.g, this.g)));
  }

  private segment(
    ms: number,
    motion: (tau: number) => { angle: number; rate: number },
    axis: Vec3,
    acc: (tau: number) => Vec3 = () => zero,
  ): this {
    const { dtMs, jitterMs, duplicateEvery, tremor } = this.opts;
    const g0 = this.g;
    let elapsed = 0;
    while (elapsed < ms) {
      const dt = Math.max(1, dtMs + jitterMs * this.random());
      const step = Math.min(dt, ms - elapsed);
      elapsed += step;
      this.t += step;
      const tau = elapsed / 1000;
      const { angle, rate } = motion(tau);
      this.g = rotate(g0, axis, -angle);
      const a = add(add(acc(tau), this.hand()), this.noise(tremor));
      const w = add(scale(axis, rate), this.noise(tremor * 10));
      this.push(a, w);
      if (duplicateEvery > 0 && ++this.count % duplicateEvery === 0)
        this.push(a, w);
    }
    return this;
  }

  private push(a: Vec3, w: Vec3): void {
    const s: MotionSample = {
      t: this.t,
      acc: a,
      accG: add(this.g, a),
      rotRate: toRotRate(w),
    };
    const back = rotationRate(s);
    if (back.x !== w.x || back.y !== w.y || back.z !== w.z)
      throw new Error('toRotRate is out of sync with rotationRate()');
    this.samples.push(s);
  }

  // Smooth hand movement, |a| ≤ handAccel, a few Hz.
  private hand(): Vec3 {
    const k = this.opts.handAccel / Math.sqrt(3);
    const s = this.t / 1000;
    return scale(
      {
        x: Math.sin(2 * Math.PI * 1.3 * s),
        y: Math.sin(2 * Math.PI * 1.7 * s + 1),
        z: Math.sin(2 * Math.PI * 0.9 * s + 2),
      },
      k,
    );
  }

  private noise(k: number): Vec3 {
    if (k === 0) return zero;
    return scale({ x: this.random(), y: this.random(), z: this.random() }, k);
  }

  // Deterministic pseudo-random number in [-1, 1].
  private random(): number {
    this.opts.seed = (this.opts.seed * 16807) % 2147483647;
    return (this.opts.seed / 2147483647) * 2 - 1;
  }
}

const handHeld: StreamOptions = { tremor: 0.2, handAccel: 6 };

// Pointing like cursor use, phone roughly flat: yaw, pitch and a bit of
// wrist roll at cursor speed, with hand acceleration.
export function pointing(ms: number, opts: StreamOptions = {}) {
  const stream = new SampleStream('faceUp', { ...handHeld, ...opts });
  const moves: [Vec3, number][] = [
    [Z, 25],
    [X, 20],
    [Z, 25],
    [Y, 10],
  ];
  for (let i = 0; i < Math.floor(ms / 500); i++) {
    const [axis, amplitude] = moves[i % moves.length];
    stream.wobble(axis, amplitude, 1, 500);
  }
  return stream.build();
}

// Pointing with the phone raised: 40° from upright, so pitch wobble must not
// reach the stricter bottomDown threshold.
export function pointingRaised(ms: number, opts: StreamOptions = {}) {
  const tilt = 40 * deg;
  const g = add(
    scale(poseGravity('bottomDown'), Math.cos(tilt)),
    scale(poseGravity('faceUp'), Math.sin(tilt)),
  );
  const vertical = scale(g, 1 / G);
  const stream = new SampleStream(g, { ...handHeld, ...opts });
  for (let i = 0; i < Math.floor(ms / 500); i++)
    stream.wobble(i % 2 ? X : vertical, i % 2 ? 8 : 25, 1, 500);
  return stream.build();
}

// Phone on its side, slowly turning around vertical (looking around):
// past outDeg but below swing speed.
export function pointingOnSide(ms: number, opts: StreamOptions = {}) {
  return new SampleStream('onSideLeft', { ...handHeld, ...opts })
    .rest(300)
    .wobble(up('onSideLeft'), 40, 1000 / ms, ms)
    .build();
}

export const pointingVariants = { pointing, pointingRaised, pointingOnSide };

// Feeds samples through one recognizer with a real PoseTracker.
export function feed(
  recognizer: GestureRecognizer,
  samples: MotionSample[],
  poseConfig: GestureConfig['pose'] = gestureConfig.pose,
): GestureType[] {
  const poses = new PoseTracker(poseConfig);
  const events: GestureType[] = [];
  for (const s of samples) {
    const e = recognizer.update(s, poses.update(s));
    if (e) events.push(e.type);
  }
  return events;
}

// Sample timings recognizers must not depend on.
export const timings: StreamOptions[] = [
  { dtMs: 10 },
  { dtMs: 5 },
  { dtMs: 20 },
  { jitterMs: 4, duplicateEvery: 7 },
];
