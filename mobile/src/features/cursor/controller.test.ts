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

const deg = Math.PI / 180;

// Phone raised 40° from upright toward flat, like pointingRaised.
const tilted = (): Vec3 =>
  scale({ x: 0, y: Math.cos(40 * deg), z: Math.sin(40 * deg) }, 9.81);
// Flat phone rolled around its Y axis, so phone X is no longer horizontal.
const rolled = (angle: number): Vec3 =>
  scale({ x: Math.sin(angle * deg), y: 0, z: Math.cos(angle * deg) }, 9.81);

// Horizontal axis across the phone: X without its vertical part.
function across(v: Vec3): Vec3 {
  const h = { x: 1 - v.x * v.x, y: -v.x * v.y, z: -v.x * v.z };
  return scale(h, 1 / Math.hypot(h.x, h.y, h.z));
}

// Pitch tolerance in px. Rolled: pitching turns the vertical part of phone X
// into the horizontal plane, so the axis across the phone drifts a little
// away from the true pitch axis (about -1.5% here).
const grips = {
  flat: { grip: () => new SampleStream('faceUp'), pitchTol: 2 },
  upright: { grip: () => new SampleStream('bottomDown'), pitchTol: 2 },
  tilted: { grip: () => new SampleStream(tilted()), pitchTol: 2 },
  rolled30: { grip: () => new SampleStream(rolled(30)), pitchTol: 12 },
};

describe.each(Object.entries(grips))('grip %s', (_name, { grip, pitchTol }) => {
  test('yaw right gives positive dx, angle × sensitivity', () => {
    const stream = grip().rest(100);
    const s = stream.rotate(stream.vertical(), RIGHT, 300).rest(300).build();
    const { dx, dy } = run(s);
    expect(dx).toBeGreaterThan(0);
    expect(Math.abs(dx - 30 * cursorConfig.sensitivity)).toBeLessThanOrEqual(2);
    expect(Math.abs(dy)).toBeLessThanOrEqual(1);
  });

  test('pitch up gives negative dy', () => {
    const stream = grip().rest(100);
    const s = stream.rotate(across(stream.vertical()), UP, 300).rest(300);
    const { dx, dy } = run(s.build());
    expect(dy).toBeLessThan(0);
    expect(Math.abs(dy + 30 * cursorConfig.sensitivity)).toBeLessThanOrEqual(
      pitchTol,
    );
    expect(Math.abs(dx)).toBeLessThanOrEqual(1);
  });
});

test('rolled 75°: pitch fades but still moves, yaw is unchanged', () => {
  const stream = new SampleStream(rolled(75)).rest(100);
  const v = stream.vertical();
  const s = stream.rotate(across(v), UP, 300).rest(300).build();
  const { dx, dy } = run(s);
  expect(dy).toBeLessThan(-100);
  expect(dy).toBeGreaterThan(-0.8 * 30 * cursorConfig.sensitivity);
  expect(Math.abs(dx)).toBeLessThanOrEqual(1);

  const y = new SampleStream(rolled(75)).rest(100);
  const yaw = run(y.rotate(y.vertical(), RIGHT, 300).rest(300).build());
  expect(Math.abs(yaw.dx - 30 * cursorConfig.sensitivity)).toBeLessThanOrEqual(
    2,
  );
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
  expect(run(s, { freezeWhenBusy: true }, busy).commands).toEqual([]);
  expect(run(s, { freezeWhenBusy: false }, busy).dx).toBeGreaterThan(500);
});

test.each([0, cursorConfig.smoothing])(
  'resume after a freeze (smoothing %p): only the free motion counts',
  (smoothing) => {
    const stream = new SampleStream('faceUp').rest(100);
    const s = stream
      .rotate(stream.vertical(), RIGHT, 300) // busy
      .rotate(stream.vertical(), RIGHT / 3, 300) // free: 10°
      .rest(300)
      .build();
    const busy = (m: MotionSample) => m.t <= 400;
    const { dx } = run(s, { smoothing, freezeWhenBusy: true }, busy);
    expect(Math.abs(dx - 10 * cursorConfig.sensitivity)).toBeLessThanOrEqual(2);
  },
);

test('flipUp centers and drops the pending motion', () => {
  const c = createCursorController(config({ sensitivity: 1, deadzone: 0 }));
  const stream = new SampleStream('faceUp').rest(100);
  const s = stream.rotate(stream.vertical(), RIGHT, 300).rest(300).build();
  const flipAt = 250;
  const out: CursorCommand[] = [];
  for (const m of s) {
    const gestures: GestureEvent[] = m.t === flipAt ? [{ type: 'flipUp' }] : [];
    const cmds = c.update(m, gestures, false);
    if (m.t === flipAt) expect(cmds).toEqual([{ type: 'center' }]);
    if (m.t > flipAt) out.push(...cmds);
  }
  // The flip is mid-rotation: only the second half (15°) counts.
  const dx = out.reduce((sum, m) => sum + (m.type === 'move' ? m.dx : 0), 0);
  expect(Math.abs(dx - 15)).toBeLessThanOrEqual(1);
});

test('flipDown does not center', () => {
  const c = createCursorController(config({ sensitivity: 1, deadzone: 0 }));
  const s = new SampleStream('faceUp').rest(100).build();
  const cmds = s.flatMap((m) => c.update(m, [{ type: 'flipDown' }], false));
  expect(cmds).not.toContainEqual({ type: 'center' });
});

test('backward timestamp restarts instead of integrating', () => {
  const V = up('faceUp');
  const at = (t: number): MotionSample => ({
    t,
    acc: { x: 0, y: 0, z: 0 },
    accG: scale(V, 9.81),
    rotRate: toRotRate(scale(V, 100 * yawRightSign)),
  });
  // 100 deg/s for 0.3 s, clock jumps back by 0.2 s, again 0.3 s: 60°.
  const samples = [
    ...Array.from({ length: 31 }, (_, i) => at(i * 10)),
    ...Array.from({ length: 31 }, (_, i) => at(100 + i * 10)),
  ];
  expect(run(samples, { smoothing: 0, sensitivity: 1 }).dx).toBe(60);
});

// Lost: the ~25 ms around the bad samples (≈ 3.5° at ~140 deg/s), plus the
// pending px dropped on restart when smoothing.
test.each([
  [0, 4],
  [cursorConfig.smoothing, 6],
])(
  'unusable samples restart and do not poison the state (smoothing %p)',
  (smoothing, lost) => {
    const stream = new SampleStream('faceUp').rest(100);
    const s = stream.rotate(stream.vertical(), RIGHT, 300).rest(300).build();
    const ref = run(s, { smoothing, sensitivity: 1 }).dx;
    const broken = [...s];
    const i = 20;
    broken[i] = { ...s[i], rotRate: { alpha: NaN, beta: 0, gamma: 0 } };
    broken[i + 1] = { ...s[i + 1], accG: s[i + 1].acc }; // |g| = 0
    const { commands, dx } = run(broken, { smoothing, sensitivity: 1 });
    for (const m of commands)
      if (m.type === 'move') expect(Number.isFinite(m.dx + m.dy)).toBe(true);
    expect(dx).toBeGreaterThanOrEqual(ref - lost);
    expect(dx).toBeLessThanOrEqual(ref);
  },
);

describe('config sanitizing', () => {
  const stream = new SampleStream('faceUp').rest(100);
  const s = stream.rotate(stream.vertical(), RIGHT, 300).rest(300).build();
  const dx = (o: Partial<CursorConfig>) => run(s, o).dx;

  test('smoothing ≥ 1 is capped and still moves', () => {
    expect(dx({ smoothing: 1 })).toBeGreaterThan(0);
    expect(dx({ smoothing: 5 })).toBe(dx({ smoothing: 0.99 }));
  });

  test('smoothing < 0 is 0', () => {
    expect(dx({ smoothing: -1 })).toBe(dx({ smoothing: 0 }));
  });

  test('non-finite values fall back to the defaults', () => {
    const ref = dx({});
    expect(dx({ smoothing: NaN })).toBe(ref);
    expect(dx({ sensitivity: NaN })).toBe(ref);
    expect(dx({ sensitivity: Infinity })).toBe(ref);
    expect(dx({ deadzone: NaN })).toBe(ref);
  });

  test('sensitivity ≤ 0 gives no movement', () => {
    expect(run(s, { sensitivity: 0 }).commands).toEqual([]);
    expect(run(s, { sensitivity: -5 }).commands).toEqual([]);
  });

  test('setConfig sanitizes too', () => {
    const c = createCursorController();
    c.setConfig(config({ smoothing: NaN, sensitivity: Infinity }));
    let total = 0;
    for (const m of s)
      for (const cmd of c.update(m, [], false))
        if (cmd.type === 'move') total += cmd.dx;
    expect(total).toBe(dx({}));
  });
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
