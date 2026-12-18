import type { CursorCommand } from '@/features/cursor/commands';
import { cursorConfig, type CursorConfig } from '@/features/cursor/config';
import { createCursorController } from '@/features/cursor/controller';
import { pitchUpSign, yawRightSign } from '@/features/cursor/signs';
import {
  SampleStream,
  scale,
  timings,
  toRotRate,
  up,
  X,
  type StreamOptions,
} from '@/features/gestures/__fixtures__/synthetic';
import type { GestureEvent } from '@/features/gestures/types';
import type { MotionSample, Vec3 } from '@/features/motion/types';

const RIGHT = 30 * yawRightSign; // deg around vertical that turn right
const UP = 30 * pitchUpSign; // deg around phone X that lift the pointing

const config = (overrides: Partial<CursorConfig> = {}): CursorConfig => ({
  ...cursorConfig,
  ...overrides,
});

function run(
  samples: MotionSample[],
  overrides: Partial<CursorConfig> = {},
  busy: (s: MotionSample) => boolean = () => false,
) {
  const c = createCursorController(config(overrides));
  const commands: CursorCommand[] = [];
  for (const s of samples) commands.push(...c.update(s, [], busy(s)));
  const moves = commands.flatMap((m) => (m.type === 'move' ? [m] : []));
  return {
    commands,
    dx: moves.reduce((sum, m) => sum + m.dx, 0),
    dy: moves.reduce((sum, m) => sum + m.dy, 0),
  };
}

// Phone raised 40° from upright toward flat, like pointingRaised.
const tilted = (): Vec3 => {
  const t = (40 * Math.PI) / 180;
  return scale({ x: 0, y: Math.cos(t), z: Math.sin(t) }, 9.81);
};
const grips = {
  flat: () => new SampleStream('faceUp'),
  upright: () => new SampleStream('bottomDown'),
  tilted: () => new SampleStream(tilted()),
};

describe.each(Object.entries(grips))('grip %s', (_name, grip) => {
  test('yaw right gives positive dx, angle × sensitivity', () => {
    const stream = grip().rest(100);
    const s = stream.rotate(stream.vertical(), RIGHT, 300).rest(300).build();
    const { dx, dy } = run(s);
    expect(dx).toBeGreaterThan(0);
    expect(Math.abs(dx - 30 * cursorConfig.sensitivity)).toBeLessThanOrEqual(2);
    expect(Math.abs(dy)).toBeLessThanOrEqual(1);
  });

  test('pitch up gives negative dy', () => {
    const s = grip().rest(100).rotate(X, UP, 300).rest(300).build();
    const { dx, dy } = run(s);
    expect(dy).toBeLessThan(0);
    expect(Math.abs(dy + 30 * cursorConfig.sensitivity)).toBeLessThanOrEqual(2);
    expect(Math.abs(dx)).toBeLessThanOrEqual(1);
  });
});

test('yaw left and pitch down give the opposite signs', () => {
  const stream = new SampleStream('faceUp').rest(100);
  const s = stream
    .rotate(stream.vertical(), -RIGHT, 300)
    .rotate(X, -UP, 300)
    .rest(300)
    .build();
  const { dx, dy } = run(s);
  expect(dx).toBeLessThan(0);
  expect(dy).toBeGreaterThan(0);
});

test('invertX and invertY flip the directions', () => {
  const stream = new SampleStream('faceUp').rest(100);
  const s = stream
    .rotate(stream.vertical(), RIGHT, 300)
    .rotate(X, UP, 300)
    .rest(300)
    .build();
  const normal = run(s);
  const inverted = run(s, { invertX: true, invertY: true });
  expect(inverted.dx).toBe(-normal.dx);
  expect(inverted.dy).toBe(-normal.dy);
});

test('deadzone kills hand tremor', () => {
  // tremor 0.2: up to 2 deg/s per axis, below the 3 deg/s deadzone.
  const s = new SampleStream('faceUp', { tremor: 0.2 }).rest(2000).build();
  expect(run(s).commands).toEqual([]);
  expect(run(s, { deadzone: 0 }).commands).not.toEqual([]);
});

test('sensitivity scales linearly', () => {
  const stream = new SampleStream('faceUp').rest(100);
  const s = stream.rotate(stream.vertical(), RIGHT, 300).rest(300).build();
  const low = run(s, { sensitivity: 10 }).dx;
  const high = run(s, { sensitivity: 40 }).dx;
  expect(Math.abs(high - 4 * low)).toBeLessThanOrEqual(2);
});

test('slow motion accumulates via the remainder', () => {
  // 10° in 4 s at 1 px/deg: about 0.04 px per sample.
  const stream = new SampleStream('faceUp').rest(100);
  const s = stream.rotate(stream.vertical(), RIGHT / 3, 4000).build();
  const { commands, dx } = run(s, { sensitivity: 1, deadzone: 0 });
  expect(dx).toBe(10);
  for (const m of commands) expect(m).toEqual({ type: 'move', dx: 1, dy: 0 });
});

test('freeze while busy: no movement and no jump after', () => {
  const stream = new SampleStream('faceUp').rest(100);
  const s = stream.rotate(stream.vertical(), RIGHT, 300).rest(300).build();
  const busy = (m: MotionSample) => m.t <= 400;
  expect(run(s, {}, busy).commands).toEqual([]);
  expect(run(s, { freezeWhenBusy: false }, busy).dx).toBeGreaterThan(500);
});

test('busy only part of the motion: only the rest moves the cursor', () => {
  const stream = new SampleStream('faceUp').rest(100);
  const s = stream
    .rotate(stream.vertical(), RIGHT, 300) // busy
    .rotate(stream.vertical(), RIGHT / 3, 300) // free: 10°
    .rest(300)
    .build();
  const busy = (m: MotionSample) => m.t <= 400;
  const { dx } = run(s, { smoothing: 0 }, busy);
  expect(Math.abs(dx - 10 * cursorConfig.sensitivity)).toBeLessThanOrEqual(2);
});

test('flipDown centers and drops the pending motion', () => {
  const c = createCursorController(config({ sensitivity: 1, deadzone: 0 }));
  const stream = new SampleStream('faceUp').rest(100);
  const s = stream.rotate(stream.vertical(), RIGHT, 300).rest(300).build();
  const flipAt = 250;
  const out: CursorCommand[] = [];
  for (const m of s) {
    const gestures: GestureEvent[] =
      m.t === flipAt ? [{ type: 'flipDown' }] : [];
    const cmds = c.update(m, gestures, false);
    if (m.t === flipAt) expect(cmds).toEqual([{ type: 'center' }]);
    if (m.t > flipAt) out.push(...cmds);
  }
  // After the flip only the motion after it counts (< the full 30°).
  const dx = out.reduce((sum, m) => sum + (m.type === 'move' ? m.dx : 0), 0);
  expect(dx).toBeGreaterThan(0);
  expect(dx).toBeLessThan(25);
});

test('no integration across a sample gap', () => {
  const V = up('faceUp');
  const at = (t: number): MotionSample => ({
    t,
    acc: { x: 0, y: 0, z: 0 },
    accG: scale(V, 9.81),
    rotRate: toRotRate(scale(V, 100 * yawRightSign)),
  });
  // 100 deg/s for 0.3 s, a 2 s gap, again 0.3 s: 60°, not 260°.
  const samples = [
    ...Array.from({ length: 31 }, (_, i) => at(i * 10)),
    ...Array.from({ length: 31 }, (_, i) => at(2300 + i * 10)),
  ];
  const { dx } = run(samples, { smoothing: 0, sensitivity: 1 });
  expect(dx).toBe(60);
});

test('setConfig applies immediately, reset clears the state', () => {
  const c = createCursorController(config({ smoothing: 0 }));
  const stream = new SampleStream('faceUp').rest(100);
  const s = stream.rotate(stream.vertical(), RIGHT, 300).build();
  const dxAt = (i: number) => {
    const [m] = c.update(s[i], [], false);
    return m?.type === 'move' ? m.dx : 0;
  };
  for (let i = 0; i < 20; i++) dxAt(i);
  const before = dxAt(20); // mid-rotation, ~100 deg/s
  expect(before).toBeGreaterThan(0);
  c.setConfig(config({ smoothing: 0, sensitivity: 0 }));
  expect(dxAt(21)).toBe(0);
  c.setConfig(config({ smoothing: 0 }));
  dxAt(22);
  c.reset();
  // First sample after reset only restarts.
  expect(c.update(s[23], [], false)).toEqual([]);
  expect(dxAt(24)).toBeGreaterThan(0);
});

describe('results do not depend on sample timing', () => {
  const stream = (opts: StreamOptions) => {
    const st = new SampleStream('faceUp', opts).rest(100);
    return st
      .rotate(st.vertical(), RIGHT, 300)
      .rotate(X, UP, 300)
      .rest(500)
      .build();
  };
  const ref = stream({ dtMs: 10 });

  test.each(timings)('timing %o: total', (opts) => {
    const { dx, dy } = run(stream(opts));
    expect(Math.abs(dx - run(ref).dx)).toBeLessThanOrEqual(2);
    expect(Math.abs(dy - run(ref).dy)).toBeLessThanOrEqual(2);
  });

  // Mid-motion the smoothed cursor lags behind the raw one by the same
  // fraction (about half at 0.9) for any sample interval.
  test.each(timings)('timing %o: smoothing lag', (opts) => {
    const lag = (s: MotionSample[]) => {
      const mid = s.filter((m) => m.t <= 250);
      return run(mid, { smoothing: 0.9 }).dx / run(mid, { smoothing: 0 }).dx;
    };
    expect(lag(ref)).toBeLessThan(0.6);
    expect(Math.abs(lag(stream(opts)) - lag(ref))).toBeLessThanOrEqual(0.03);
  });
});
