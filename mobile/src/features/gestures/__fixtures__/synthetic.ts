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

// Gravity ("up" in phone axes) for a pose.
export function poseGravity(pose: Exclude<Pose, 'between'>): Vec3 {
  const { axis, sign } = poseAxes[pose];
  return { x: 0, y: 0, z: 0, [axis]: sign * G };
}

// Unit vector pointing up, i.e. the vertical axis in phone coordinates.
export function up(pose: Exclude<Pose, 'between'>): Vec3 {
  return scale(poseGravity(pose), 1 / G);
}

// Inverse of rotationRate(): phone-axis rates → raw Expo fields.
function toRotRate(w: Vec3): MotionSample['rotRate'] {
  return { alpha: w.z, beta: w.x, gamma: w.y };
}

type Options = { dtMs?: number; tremor?: number; seed?: number };

// Builder for a continuous sample stream.
// Rotations are of the phone around a phone-fixed axis (right-hand rule),
// so gravity in phone axes turns the opposite way.
export class SampleStream {
  private t = 0;
  private g: Vec3;
  private readonly samples: MotionSample[] = [];
  private readonly dtMs: number;
  private readonly tremor: number;
  private seed: number;

  constructor(start: Exclude<Pose, 'between'> | Vec3, opts: Options = {}) {
    this.g = typeof start === 'string' ? poseGravity(start) : start;
    this.dtMs = opts.dtMs ?? 10;
    this.tremor = opts.tremor ?? 0; // m/s² and 10× in deg/s
    this.seed = opts.seed ?? 1;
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

  private segment(
    ms: number,
    motion: (tau: number) => { angle: number; rate: number },
    axis: Vec3,
    acc: (tau: number) => Vec3 = () => ({ x: 0, y: 0, z: 0 }),
  ): this {
    const g0 = this.g;
    for (let elapsed = this.dtMs; elapsed <= ms; elapsed += this.dtMs) {
      const tau = elapsed / 1000;
      const { angle, rate } = motion(tau);
      this.g = rotate(g0, axis, -angle);
      this.push(
        add(acc(tau), this.noise(1)),
        add(scale(axis, rate), this.noise(10)),
      );
    }
    return this;
  }

  private push(a: Vec3, w: Vec3): void {
    this.t += this.dtMs;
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

  // Deterministic pseudo-random tremor.
  private noise(k: number): Vec3 {
    if (this.tremor === 0) return { x: 0, y: 0, z: 0 };
    const r = () => {
      this.seed = (this.seed * 16807) % 2147483647;
      return (this.seed / 2147483647) * 2 - 1;
    };
    return scale({ x: r(), y: r(), z: r() }, this.tremor * k);
  }
}

// Pointing like cursor use: phone roughly flat, pitch and yaw wobble at
// moderate speed, a bit of wrist roll and hand acceleration.
export function pointing(ms: number, opts: Options = {}): MotionSample[] {
  const stream = new SampleStream('faceUp', { tremor: 0.2, ...opts });
  const parts = Math.floor(ms / 500);
  for (let i = 0; i < parts; i++) {
    const axis = [Z, X, Z, Y][i % 4];
    const amplitude = axis === Y ? 10 : 20;
    stream.wobble(axis, amplitude, 1, 500);
  }
  return stream.build();
}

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
