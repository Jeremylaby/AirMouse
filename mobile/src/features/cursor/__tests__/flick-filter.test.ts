import { cursorConfig, type CursorConfig } from '@/features/cursor/config';
import { createCursorController } from '@/features/cursor/controller';
import { FlickFilter } from '@/features/cursor/flick-filter';
import type { Angles, Pixels } from '@/features/cursor/types';
import type { GestureEvent } from '@/features/gestures/types';
import type { MotionSample } from '@/shared/motion/types';

// deg, + is right and up; ms
type Segment =
  | { type: 'turn'; yaw: number; pitch: number; ms: number; busy?: boolean }
  | { type: 'glide'; yaw: number; pitch: number; ms: number }
  | { type: 'rest'; ms: number; busy?: boolean }
  | { type: 'gap'; ms: number }
  | { type: 'recenter' };

type Frame = { sample: MotionSample; busy: boolean; gestures: GestureEvent[] };

const stepMs = 10;
const g = 9.81;
const flipUp: GestureEvent = { type: 'flip', direction: 'up' };

// Phone face up: down is -z, yaw right is -gamma, pitch up is +alpha.
function faceUpSample(t: number, yawRate: number, pitchRate: number) {
  return {
    t,
    acc: { x: 0, y: 0, z: 0 },
    accG: { x: 0, y: 0, z: -g },
    rotRate: { alpha: pitchRate, beta: 0, gamma: -yawRate },
  };
}

// 1/s, sine speed profile: starts and ends at rest, integrates to 1 over ms
function sineFactor(tInTurn: number, ms: number) {
  return (Math.PI / (2 * ms)) * Math.sin((Math.PI * tInTurn) / ms) * 1000;
}

function rateFactor(seg: Segment, local: number): number {
  if (seg.type === 'turn') return sineFactor(local, seg.ms);
  if (seg.type === 'glide') return 1000 / seg.ms;
  return 0;
}

function motionStream(segments: Segment[]): Frame[] {
  const frames: Frame[] = [];
  let t = 0;
  const push = (yawRate: number, pitchRate: number, busy = false) =>
    frames.push({
      sample: faceUpSample(t, yawRate, pitchRate),
      busy,
      gestures: [],
    });
  for (const seg of segments) {
    if (seg.type === 'recenter') {
      push(0, 0);
      frames[frames.length - 1].gestures = [flipUp];
      t += stepMs;
      continue;
    }
    if (seg.type === 'gap') {
      t += seg.ms;
      continue;
    }
    for (let local = 0; local < seg.ms; local += stepMs) {
      const k = rateFactor(seg, local);
      const busy = 'busy' in seg && seg.busy === true;
      if (seg.type === 'rest') push(0, 0, busy);
      else push(seg.yaw * k, seg.pitch * k, busy);
      t += stepMs;
    }
  }
  push(0, 0);
  return frames;
}

// no deadzone, it eats more of slow turns than of fast ones
const config: CursorConfig = { ...cursorConfig, smoothing: 0, deadzone: 0 };
const pxPerDeg = config.sensitivity;
const calm: Segment = { type: 'rest', ms: 200 };

function run(segments: Segment[], overrides: Partial<CursorConfig> = {}) {
  const controller = createCursorController({ ...config, ...overrides });
  const moves: Pixels[] = [];
  let centered = false;
  for (const { sample, busy, gestures } of motionStream([calm, ...segments]))
    for (const c of controller.update(sample, { gestures, busy }))
      if (c.type === 'move') moves.push({ x: c.dx, y: c.dy });
      else {
        centered = true;
        moves.length = 0;
      }
  const total = moves.reduce((a, m) => ({ x: a.x + m.x, y: a.y + m.y }), {
    x: 0,
    y: 0,
  });
  return { moves, total, centered };
}

function maxStepPx(moves: Pixels[]) {
  return Math.max(...moves.map((m) => Math.hypot(m.x, m.y)));
}

// 10 ms samples of a sine turn are off by a few px
const samplingPx = 3;
// a tenth of a 10° flick
const tolerancePx = 0.1 * 10 * pxPerDeg;

const flickRight: Segment = { type: 'turn', yaw: 10, pitch: 0, ms: 80 };
const backLeft: Segment = { type: 'turn', yaw: -10, pitch: 0, ms: 150 };
const rest: Segment = { type: 'rest', ms: 300 };
const flickPx = 10 * pxPerDeg;

describe('through the controller', () => {
  test('flick keeps the cursor where the flick left it', () => {
    const { moves, total } = run([flickRight, backLeft, rest]);
    expect(Math.abs(total.x - flickPx)).toBeLessThan(tolerancePx);
    expect(moves.every((m) => m.x >= 0)).toBe(true);
  });

  test('flick works with the default deadzone', () => {
    const { total } = run([flickRight, backLeft, rest], {
      deadzone: cursorConfig.deadzone,
    });
    expect(Math.abs(total.x - flickPx)).toBeLessThan(tolerancePx);
  });

  test('without the filter the cursor comes back', () => {
    const { total } = run([flickRight, backLeft, rest], { flickFilter: false });
    expect(Math.abs(total.x)).toBeLessThanOrEqual(samplingPx);
  });

  test('pitch-only flick keeps the cursor up', () => {
    const { total } = run([
      { type: 'turn', yaw: 0, pitch: 10, ms: 80 },
      { type: 'turn', yaw: 0, pitch: -10, ms: 150 },
      rest,
    ]);
    expect(Math.abs(total.y + flickPx)).toBeLessThan(tolerancePx);
    expect(Math.abs(total.x)).toBeLessThanOrEqual(samplingPx);
  });

  test('diagonal flick keeps both axes', () => {
    const { total } = run([
      { type: 'turn', yaw: 7, pitch: 7, ms: 80 },
      { type: 'turn', yaw: -7, pitch: -7, ms: 150 },
      rest,
    ]);
    expect(Math.abs(total.x - 7 * pxPerDeg)).toBeLessThan(tolerancePx);
    expect(Math.abs(total.y + 7 * pxPerDeg)).toBeLessThan(tolerancePx);
  });

  test('sideways part of a curved return is swallowed too', () => {
    const { total } = run([
      flickRight,
      { type: 'turn', yaw: -10, pitch: 3, ms: 150 },
      rest,
    ]);
    expect(Math.abs(total.x - flickPx)).toBeLessThan(tolerancePx);
    expect(Math.abs(total.y)).toBeLessThanOrEqual(samplingPx);
  });

  test('long move is pointing, its way back is tracked', () => {
    const { total } = run([
      { type: 'turn', yaw: 40, pitch: 0, ms: 400 },
      { type: 'turn', yaw: -40, pitch: 0, ms: 400 },
      rest,
    ]);
    expect(Math.abs(total.x)).toBeLessThanOrEqual(samplingPx);
  });

  test('slow move is pointing, its way back is tracked', () => {
    const { total } = run([
      { type: 'turn', yaw: 10, pitch: 0, ms: 240 },
      backLeft,
      rest,
    ]);
    expect(Math.abs(total.x)).toBeLessThanOrEqual(samplingPx);
  });

  test('fast correction after slow pointing is tracked', () => {
    const { total } = run([
      { type: 'glide', yaw: 10, pitch: 0, ms: 1000 },
      { type: 'turn', yaw: -3, pitch: 0, ms: 30 },
      { type: 'turn', yaw: 3, pitch: 0, ms: 60 },
      rest,
    ]);
    expect(Math.abs(total.x - 10 * pxPerDeg)).toBeLessThan(2 * samplingPx);
  });

  test('correction and re-correction after a fast move are tracked', () => {
    const { total } = run([
      { type: 'turn', yaw: 20, pitch: 0, ms: 600 },
      { type: 'turn', yaw: -3, pitch: 0, ms: 30 },
      { type: 'turn', yaw: 3, pitch: 0, ms: 60 },
      rest,
    ]);
    expect(Math.abs(total.x - 20 * pxPerDeg)).toBeLessThan(2 * samplingPx);
  });

  test('repeated flicks add up, like lifting a mouse', () => {
    const { total } = run([flickRight, backLeft, flickRight, backLeft, rest]);
    expect(Math.abs(total.x - 2 * flickPx)).toBeLessThan(2 * tolerancePx);
  });

  test('three quick flicks without pauses add up', () => {
    const { moves, total } = run([
      flickRight,
      backLeft,
      flickRight,
      backLeft,
      flickRight,
      backLeft,
      rest,
    ]);
    expect(Math.abs(total.x - 3 * flickPx)).toBeLessThan(3 * tolerancePx);
    expect(moves.every((m) => m.x >= 0)).toBe(true);
  });

  test('flickCalmMs 0 needs no calm and does not crash', () => {
    const { total } = run([flickRight, backLeft, rest], { flickCalmMs: 0 });
    expect(Math.abs(total.x - flickPx)).toBeLessThan(tolerancePx);
  });

  test('turning the filter on starts with a fresh history', () => {
    // calm while on, pointing while off, then a fast small move right after
    // turning it on: no calm before it, so its way back is tracked
    const frames = motionStream([
      calm,
      { type: 'turn', yaw: 20, pitch: 0, ms: 600 },
      { type: 'turn', yaw: 3, pitch: 0, ms: 20 },
      { type: 'turn', yaw: -3, pitch: 0, ms: 60 },
      rest,
    ]);
    const totalX = (switchFilter: boolean) => {
      const controller = createCursorController({
        ...config,
        flickFilter: false,
      });
      let x = 0;
      for (const { sample, busy, gestures } of frames) {
        if (switchFilter && sample.t === 0) controller.setConfig(config);
        if (switchFilter && sample.t === 200)
          controller.setConfig({ ...config, flickFilter: false });
        if (switchFilter && sample.t === 800) controller.setConfig(config);
        for (const c of controller.update(sample, { gestures, busy }))
          if (c.type === 'move') x += c.dx;
      }
      return x;
    };
    expect(Math.abs(totalX(true) - totalX(false))).toBeLessThanOrEqual(1);
  });

  test('a move in the flick direction continues the cursor', () => {
    const { total } = run([
      flickRight,
      { type: 'rest', ms: 50 },
      { type: 'turn', yaw: 30, pitch: 0, ms: 400 },
      rest,
    ]);
    expect(Math.abs(total.x - 40 * pxPerDeg)).toBeLessThan(2 * tolerancePx);
  });

  test.each([140, 160])(
    'a %i ms hold before the return does not end the swallowing',
    (ms) => {
      const { total } = run([flickRight, { type: 'rest', ms }, backLeft]);
      expect(Math.abs(total.x - flickPx)).toBeLessThan(tolerancePx);
    },
  );

  test('a long hold before the return ends the swallowing', () => {
    const { total } = run([flickRight, { type: 'rest', ms: 400 }, backLeft]);
    expect(Math.abs(total.x)).toBeLessThan(tolerancePx);
  });

  test('a pause in the middle of the return ends the swallowing', () => {
    const half: Segment = { type: 'turn', yaw: -5, pitch: 0, ms: 80 };
    const { total } = run(
      [flickRight, half, { type: 'rest', ms: 200 }, half, rest],
      { flickReturnTimeFactor: 10 },
    );
    expect(Math.abs(total.x - flickPx / 2)).toBeLessThan(tolerancePx);
  });

  test('timeout ends the swallowing of a slow return', () => {
    const slowBack: Segment = { type: 'turn', yaw: -10, pitch: 0, ms: 1500 };
    const { moves, total } = run([flickRight, slowBack, rest], {
      flickPauseMs: 10_000,
      flickRestSpeed: 1,
    });
    // only the start of the return is swallowed
    expect(total.x).toBeGreaterThan(samplingPx);
    expect(total.x).toBeLessThan(flickPx - tolerancePx);
    expect(moves.some((m) => m.x < 0)).toBe(true);
  });

  test('overshoot past the start moves the cursor without a jump', () => {
    const segments: Segment[] = [
      flickRight,
      { type: 'turn', yaw: -15, pitch: 0, ms: 150 },
      rest,
    ];
    const { moves, total } = run(segments);
    const unfiltered = run(segments, { flickFilter: false });
    const swallowedDeg = 10 * config.flickReturnRatio;
    const expected = (10 - (15 - swallowedDeg)) * pxPerDeg;
    expect(Math.abs(total.x - expected)).toBeLessThan(tolerancePx);
    expect(maxStepPx(moves)).toBeLessThanOrEqual(
      maxStepPx(unfiltered.moves) + 1,
    );
  });

  test('a flick frozen by busy does not move the cursor back after', () => {
    const { moves, total } = run(
      [
        { type: 'turn', yaw: 10, pitch: 0, ms: 80, busy: true },
        { type: 'rest', ms: 150, busy: true },
        backLeft,
        rest,
      ],
      { freezeWhenBusy: true, flickReturnTimeFactor: 10 },
    );
    expect(moves.every((m) => m.x >= 0)).toBe(true);
    expect(Math.abs(total.x)).toBeLessThanOrEqual(samplingPx);
  });

  test('recenter during swallowing starts clean', () => {
    const { total, centered } = run([
      flickRight,
      { type: 'turn', yaw: -3, pitch: 0, ms: 50 },
      { type: 'recenter' },
      { type: 'rest', ms: 50 },
      { type: 'turn', yaw: -5, pitch: 0, ms: 300 },
      rest,
    ]);
    expect(centered).toBe(true);
    expect(Math.abs(total.x + 5 * pxPerDeg)).toBeLessThan(tolerancePx);
  });

  test('a gap in the middle of the return does not move the cursor back', () => {
    const half: Segment = { type: 'turn', yaw: -5, pitch: 0, ms: 80 };
    const { moves, total } = run(
      [flickRight, half, { type: 'gap', ms: 150 }, half, rest],
      { flickReturnTimeFactor: 10 },
    );
    expect(moves.every((m) => m.x >= 0)).toBe(true);
    expect(Math.abs(total.x - flickPx)).toBeLessThan(tolerancePx);
  });
});

describe('FlickFilter', () => {
  // constant rates, turned exactly rate × dt
  function feed(
    filter: FlickFilter,
    from: number,
    ms: number,
    yawRate: number,
  ): { t: number; out: Angles[] } {
    const out: Angles[] = [];
    let t = from;
    for (let i = 0; i < ms / stepMs; i++) {
      t += stepMs;
      const turned = { yaw: (yawRate * stepMs) / 1000, pitch: 0 };
      out.push(filter.filter(t, { yaw: yawRate, pitch: 0 }, turned));
    }
    return { t, out };
  }

  const sumYaw = (out: Angles[]) => out.reduce((a, o) => a + o.yaw, 0);

  function afterFlick(gapMs: number) {
    const filter = new FlickFilter(cursorConfig);
    let { t } = feed(filter, 0, 200, 0);
    ({ t } = feed(filter, t, 50, 200));
    if (gapMs > 0) ({ t } = feed(filter, t, gapMs, 0));
    return { filter, t };
  }

  test('a stop ends the flick, the return is swallowed', () => {
    const { filter, t } = afterFlick(50);
    expect(sumYaw(feed(filter, t, 50, -200).out)).toBeCloseTo(0);
  });

  test('a turn back ends the flick, the return is swallowed', () => {
    const { filter, t } = afterFlick(0);
    expect(sumYaw(feed(filter, t, 50, -200).out)).toBeCloseTo(0);
  });

  test('a short dip does not split a fast move', () => {
    const filter = new FlickFilter(cursorConfig);
    let { t } = feed(filter, 0, 200, 0);
    ({ t } = feed(filter, t, 50, 200));
    ({ t } = feed(filter, t, 20, 0));
    // 20° in all, more than flickMaxDeg: pointing
    ({ t } = feed(filter, t, 50, 200));
    ({ t } = feed(filter, t, 50, 0));
    expect(sumYaw(feed(filter, t, 50, -200).out)).toBeCloseTo(-10);
  });

  test('the return is swallowed until the timeout', () => {
    const { filter, t } = afterFlick(50);
    // flick lasted 50 ms, factor 3: swallowed for 150 ms of return
    const { out } = feed(filter, t, 300, -20);
    expect(sumYaw(out.slice(0, 14))).toBeCloseTo(0);
    expect(sumYaw(out.slice(16))).toBeLessThan(0);
  });

  test('setConfig keeps the swallowing going', () => {
    const { filter, t } = afterFlick(50);
    filter.setConfig({ ...cursorConfig, flickMinSpeed: 300 });
    expect(sumYaw(feed(filter, t, 50, -200).out)).toBeCloseTo(0);
  });
});
