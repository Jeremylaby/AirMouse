import { cursorConfig, type CursorConfig } from '@/features/cursor/config';
import { createCursorController } from '@/features/cursor/controller';
import type { Pixels } from '@/features/cursor/types';
import type { MotionSample } from '@/shared/motion/types';

// deg, + is right and up; ms
type Segment =
  | { type: 'turn'; yaw: number; pitch: number; ms: number }
  | { type: 'rest'; ms: number };

const stepMs = 10;
const g = 9.81;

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
function rateFactor(tInTurn: number, ms: number) {
  return (Math.PI / (2 * ms)) * Math.sin((Math.PI * tInTurn) / ms) * 1000;
}

function motionStream(segments: Segment[]): MotionSample[] {
  const samples: MotionSample[] = [];
  let t = 0;
  for (const seg of segments) {
    for (let local = 0; local < seg.ms; local += stepMs) {
      if (seg.type === 'rest') samples.push(faceUpSample(t, 0, 0));
      else {
        const k = rateFactor(local, seg.ms);
        samples.push(faceUpSample(t, seg.yaw * k, seg.pitch * k));
      }
      t += stepMs;
    }
  }
  samples.push(faceUpSample(t, 0, 0));
  return samples;
}

// no deadzone, it eats more of slow turns than of fast ones
const config: CursorConfig = { ...cursorConfig, smoothing: 0, deadzone: 0 };
const pxPerDeg = config.sensitivity;

function run(segments: Segment[], overrides: Partial<CursorConfig> = {}) {
  const controller = createCursorController({ ...config, ...overrides });
  const moves: Pixels[] = [];
  for (const s of motionStream([{ type: 'rest', ms: 100 }, ...segments]))
    for (const c of controller.update(s, { gestures: [], busy: false }))
      if (c.type === 'move') moves.push({ x: c.dx, y: c.dy });
  const total = moves.reduce((a, m) => ({ x: a.x + m.x, y: a.y + m.y }), {
    x: 0,
    y: 0,
  });
  return { moves, total };
}

const flickRight: Segment = { type: 'turn', yaw: 10, pitch: 0, ms: 80 };
const backLeft: Segment = { type: 'turn', yaw: -10, pitch: 0, ms: 150 };
const rest: Segment = { type: 'rest', ms: 300 };

// 10 ms samples of a sine turn are off by a few px
const samplingPx = 3;
// a tenth of a 10° flick
const tolerancePx = 0.1 * 10 * pxPerDeg;

test('flick keeps the cursor where the flick left it', () => {
  const { moves, total } = run([flickRight, backLeft, rest]);
  expect(Math.abs(total.x - 10 * pxPerDeg)).toBeLessThan(tolerancePx);
  expect(moves.every((m) => m.x >= 0)).toBe(true);
});

test('flick works with the default deadzone', () => {
  const { total } = run([flickRight, backLeft, rest], {
    deadzone: cursorConfig.deadzone,
  });
  expect(Math.abs(total.x - 10 * pxPerDeg)).toBeLessThan(tolerancePx);
});

test('without the filter the cursor comes back', () => {
  const { total } = run([flickRight, backLeft, rest], { flickFilter: false });
  expect(Math.abs(total.x)).toBeLessThanOrEqual(samplingPx);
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

test('repeated flicks add up, like lifting a mouse', () => {
  const { total } = run([flickRight, backLeft, flickRight, backLeft, rest]);
  expect(Math.abs(total.x - 20 * pxPerDeg)).toBeLessThan(2 * tolerancePx);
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

test('diagonal flick keeps both axes', () => {
  const { total } = run([
    { type: 'turn', yaw: 7, pitch: 7, ms: 80 },
    { type: 'turn', yaw: -7, pitch: -7, ms: 150 },
    rest,
  ]);
  expect(Math.abs(total.x - 7 * pxPerDeg)).toBeLessThan(tolerancePx);
  expect(Math.abs(total.y + 7 * pxPerDeg)).toBeLessThan(tolerancePx);
});

test('a pause after the flick ends the swallowing', () => {
  const { total } = run([flickRight, { type: 'rest', ms: 300 }, backLeft]);
  expect(Math.abs(total.x)).toBeLessThan(tolerancePx);
});

test('timeout ends the swallowing of a slow return', () => {
  const slowBack: Segment = { type: 'turn', yaw: -10, pitch: 0, ms: 1500 };
  const { moves, total } = run([flickRight, slowBack, rest], {
    flickPauseMs: 10_000,
    flickRestSpeed: 1,
  });
  expect(total.x).toBeGreaterThan(tolerancePx);
  expect(total.x).toBeLessThan(10 * pxPerDeg - tolerancePx);
  expect(moves.some((m) => m.x < 0)).toBe(true);
});

test('overshoot past the start moves the cursor without a jump', () => {
  const { moves, total } = run([
    flickRight,
    { type: 'turn', yaw: -15, pitch: 0, ms: 150 },
    rest,
  ]);
  const swallowedDeg = 10 * config.flickReturnRatio;
  const expected = (10 - (15 - swallowedDeg)) * pxPerDeg;
  expect(Math.abs(total.x - expected)).toBeLessThan(tolerancePx);
  const maxStepPx = Math.max(...moves.map((m) => Math.abs(m.x)));
  expect(maxStepPx).toBeLessThan(50);
});
