// Threshold analysis for TestRecording JSON files (src/features/gestures/recording.ts).
// Usage: npm run analyze -- [-o out.html] <recording.json...>
// Prints a text summary and writes a self-contained HTML report with charts.
// Formula numbers refer to the motion gestures plan.
import { readFileSync, writeFileSync } from 'node:fs';
import { basename } from 'node:path';

// Same mapping as rotationRate() in src/features/motion/physics.ts.
// Flip here (and there) if device verification shows another mapping.
const ROTATION_AXES = { x: 'alpha', y: 'beta', z: 'gamma' };

// Recordings before the gesture event change stored plain strings like 'rollLeft'.
const gestureLabel = (g) =>
  g == null
    ? 'null'
    : typeof g === 'string'
      ? g
      : g.type === 'shake'
        ? g.type
        : `${g.type} ${g.direction}`;

const DEFAULT_ROLL_WINDOW_MS = 500; // when the recording has no config
const DEFAULT_ENTER_MAX_DEG = 45; // when the recording has no config
const CALM_POSE_SPEED = 20; // deg/s, "calm" for pose sign summary
const MAX_POINTS = 1500; // per chart, min/max decimated

const AXES = ['x', 'y', 'z'];
const len = (v) => Math.hypot(v.x, v.y, v.z);
const sign = (v) => (v < 0 ? '-' : '+');
const max = (a) => a.reduce((m, v) => (v > m ? v : m), -Infinity);
const min = (a) => a.reduce((m, v) => (v < m ? v : m), Infinity);
const maxAbs = (a) =>
  a.reduce((m, v) => (Math.abs(v) > m ? Math.abs(v) : m), 0);
// Signed value at the largest |x|.
const peak = (a) => a.reduce((m, v) => (Math.abs(v) > Math.abs(m) ? v : m), 0);
const mean = (a) => (a.length ? a.reduce((s, v) => s + v, 0) / a.length : NaN);
const f = (v, d = 1) => (Number.isFinite(v) ? v.toFixed(d) : '-');
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);

function percentile(sorted, p) {
  if (!sorted.length) return NaN;
  return sorted[Math.min(sorted.length - 1, Math.floor(p * sorted.length))];
}

// Per-sample series from formulas 1, 2, 4, 5, 6, 7.
function compute(rec) {
  const cfg = rec.config;
  const n = rec.samples.length;
  const s = {
    t: [],
    dt: [],
    accMag: [],
    gMag: [],
    accGMag: [],
    g: { x: [], y: [], z: [] },
    theta: [],
    axis: [],
    omega: [],
    omegaMag: [],
    omegaV: [],
    rollAngle: [],
    swingAngle: [],
  };
  const rollCum = []; // cumulative integral of the roll rate (Y)
  let cum = 0;
  let swing = 0;
  let calmSince = null;
  const rollWindowMs = cfg?.roll?.maxDurationMs ?? DEFAULT_ROLL_WINDOW_MS;
  const enterDeg = cfg?.pose?.enterMaxDeg ?? DEFAULT_ENTER_MAX_DEG;
  let prev = null;
  for (let k = 0; k < n; k++) {
    const smp = rec.samples[k];
    const g = {
      x: smp.accG.x - smp.acc.x,
      y: smp.accG.y - smp.acc.y,
      z: smp.accG.z - smp.acc.z,
    };
    const w = {
      x: smp.rotRate[ROTATION_AXES.x],
      y: smp.rotRate[ROTATION_AXES.y],
      z: smp.rotRate[ROTATION_AXES.z],
    };
    const gm = len(g);
    // formula 2: dominant axis and angle from it
    const axis = AXES.reduce((a, b) =>
      Math.abs(g[b]) > Math.abs(g[a]) ? b : a,
    );
    const theta =
      gm > 0
        ? (Math.acos(Math.min(1, Math.abs(g[axis]) / gm)) * 180) / Math.PI
        : NaN;
    // formula 4: rotation around vertical
    const wv = gm > 0 ? (w.x * g.x + w.y * g.y + w.z * g.z) / gm : 0;
    const wm = len(w);
    // formula 5: trapezoid integrals (dt in seconds)
    const dt = prev ? (smp.t - prev.t) / 1000 : 0;
    cum += prev ? ((w.y + prev.w.y) / 2) * dt : 0;
    // Swing exists only on the side (dominant axis x within enterMaxDeg).
    const onSide = axis === 'x' && theta <= enterDeg;
    if (!onSide) {
      swing = 0;
      calmSince = null;
    } else {
      swing += prev ? ((wv + prev.wv) / 2) * dt : 0;
      // formula 7: recenter when calm near center, or when stuck out (needs config)
      const c = cfg?.swing;
      if (c) {
        if (wm < c.recenterCalmSpeed) {
          calmSince ??= smp.t;
          const calmFor = smp.t - calmSince;
          if (
            (Math.abs(swing) < c.centerDeg && calmFor >= c.recenterCalmMs) ||
            calmFor >= c.stuckRecenterMs
          ) {
            swing = 0;
          }
        } else calmSince = null;
      }
    }
    rollCum.push(cum);
    let j = k;
    while (j > 0 && smp.t - rec.samples[j - 1].t <= rollWindowMs) j--;
    s.t.push(smp.t);
    s.dt.push(prev ? dt * 1000 : NaN);
    s.accMag.push(len(smp.acc));
    s.gMag.push(gm);
    s.accGMag.push(len(smp.accG));
    for (const a of AXES) s.g[a].push(g[a]);
    s.theta.push(theta);
    s.axis.push(axis);
    s.omega.push(w);
    s.omegaMag.push(wm);
    s.omegaV.push(wv);
    s.rollAngle.push(cum - rollCum[j]);
    s.swingAngle.push(swing);
    prev = { t: smp.t, w, wv };
  }
  return s;
}

function stepRange(rec, s, step) {
  const idx = [];
  for (let k = 0; k < s.t.length; k++) {
    if (s.t[k] >= step.startT && s.t[k] <= step.endT) idx.push(k);
  }
  return idx;
}

function summarize(name, rec, s) {
  const out = [];
  const log = (l = '') => out.push(l);
  const dts = s.dt.slice(1).sort((a, b) => a - b);
  log(`== ${name}`);
  log(
    `sequence: ${rec.sequence ?? '?'}  platform: ${rec.platform ?? '?'}  recorded: ${rec.recordedAt ?? '?'}`,
  );
  const dur = s.t.length ? (s.t[s.t.length - 1] - s.t[0]) / 1000 : 0;
  log(
    `samples: ${s.t.length}  duration: ${f(dur)} s  rate: ${f(dur ? (s.t.length - 1) / dur : NaN)} Hz`,
  );
  log(
    `dt ms: mean ${f(mean(dts), 2)}  median ${f(percentile(dts, 0.5), 2)}  p95 ${f(percentile(dts, 0.95), 2)}  max ${f(max(dts), 2)}` +
      (rec.config
        ? `  (configured ${rec.config.sensor.updateIntervalMs})`
        : ''),
  );
  log(
    `|g| m/s2 (expect ~9.81): mean ${f(mean(s.gMag), 2)}  min ${f(min(s.gMag), 2)}  max ${f(max(s.gMag), 2)}`,
  );
  log();
  log(
    'step  expected     |acc|max  roll@peak  swing@peak  w_v@peak  |w|max   received (signed values at largest |x|)',
  );
  rec.steps.forEach((step) => {
    const idx = stepRange(rec, s, step);
    const pick = (a) => idx.map((k) => a[k]);
    const got =
      (step.received ?? [])
        .map((r) => gestureLabel(r.gesture ?? r.type))
        .join(',') || '-';
    log(
      [
        String(step.index).padEnd(5),
        gestureLabel(step.expected).padEnd(12),
        f(maxAbs(pick(s.accMag))).padStart(8),
        f(peak(pick(s.rollAngle))).padStart(13),
        f(peak(pick(s.swingAngle))).padStart(11),
        f(peak(pick(s.omegaV))).padStart(9),
        f(maxAbs(pick(s.omegaMag))).padStart(7),
        '  ' + got,
      ].join(' '),
    );
  });
  // Pose signs: mean g per axis over calm samples, grouped by dominant axis and sign.
  log();
  log('pose signs (calm samples, mean g in m/s2 per dominant axis and sign):');
  const enterDeg = rec.config?.pose?.enterMaxDeg ?? DEFAULT_ENTER_MAX_DEG;
  const groups = new Map();
  for (let k = 0; k < s.t.length; k++) {
    if (s.omegaMag[k] >= CALM_POSE_SPEED || s.gMag[k] === 0) continue;
    if (!(s.theta[k] <= enterDeg)) continue;
    const key = s.axis[k] + sign(s.g[s.axis[k]][k]);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(k);
  }
  if (!groups.size) log('  no calm samples');
  for (const [key, idx] of [...groups].sort()) {
    if (idx.length < 20) continue; // ignore transitions
    const m = (a) => f(mean(idx.map((k) => a[k])), 2);
    log(
      `  ${key[0]} ${key[1]}: g=(${m(s.g.x)}, ${m(s.g.y)}, ${m(s.g.z)})  n=${idx.length}`,
    );
  }
  return out.join('\n');
}

// --- HTML / SVG ---

const COLORS = ['#2a6fdb', '#d9622b', '#2a9d5c', '#8a4fd1', '#c23b7a'];
const W = 1000;
const H = 150;
const PAD = { l: 52, r: 12, t: 8, b: 18 };

// Min/max decimation so spikes survive.
function decimate(t, y) {
  const n = t.length;
  if (n <= MAX_POINTS) return t.map((v, i) => [v, y[i]]);
  const size = Math.ceil(n / (MAX_POINTS / 2));
  const pts = [];
  for (let a = 0; a < n; a += size) {
    let lo = a;
    let hi = a;
    for (let k = a; k < Math.min(n, a + size); k++) {
      if (y[k] < y[lo]) lo = k;
      if (y[k] > y[hi]) hi = k;
    }
    for (const k of lo < hi ? [lo, hi] : [hi, lo]) pts.push([t[k], y[k]]);
  }
  return pts;
}

// series: [{label, y}], lines: [{label, v}]
function chart(title, unit, rec, s, series, lines) {
  const t0 = s.t[0] ?? 0;
  const t1 = s.t[s.t.length - 1] ?? 1;
  let lo = 0;
  let hi = 0;
  for (const v of [
    ...lines.map((l) => l.v),
    ...series.flatMap((x) => [min(x.y), max(x.y)]),
  ]) {
    if (Number.isFinite(v)) {
      lo = Math.min(lo, v);
      hi = Math.max(hi, v);
    }
  }
  if (hi - lo < 1e-9) hi = lo + 1;
  const m = (hi - lo) * 0.05;
  lo -= m;
  hi += m;
  const X = (t) => PAD.l + ((t - t0) / (t1 - t0 || 1)) * (W - PAD.l - PAD.r);
  const Y = (v) => PAD.t + (1 - (v - lo) / (hi - lo)) * (H - PAD.t - PAD.b);
  const p = [];
  // step bands
  rec.steps.forEach((st, i) => {
    const x = X(st.startT);
    const w = Math.max(1, X(st.endT) - x);
    p.push(
      `<rect x="${x}" y="${PAD.t}" width="${w}" height="${H - PAD.t - PAD.b}" class="band${i % 2}"/>`,
    );
    p.push(
      `<text x="${x + 3}" y="${PAD.t + 9}" class="step">${esc(`${st.index}: ${gestureLabel(st.expected)}`)}</text>`,
    );
  });
  p.push(
    `<line x1="${PAD.l}" x2="${W - PAD.r}" y1="${Y(0)}" y2="${Y(0)}" class="zero"/>`,
  );
  for (const l of lines) {
    p.push(
      `<line x1="${PAD.l}" x2="${W - PAD.r}" y1="${Y(l.v)}" y2="${Y(l.v)}" class="thr"/>`,
    );
    p.push(
      `<text x="${W - PAD.r - 2}" y="${Y(l.v) - 2}" text-anchor="end" class="thrt">${esc(l.label)} ${f(l.v, 2)}</text>`,
    );
  }
  series.forEach((x, i) => {
    const pts = decimate(s.t, x.y).filter((q) => Number.isFinite(q[1]));
    p.push(
      `<polyline fill="none" stroke="${COLORS[i % COLORS.length]}" stroke-width="1" points="${pts.map(([a, b]) => `${X(a).toFixed(1)},${Y(b).toFixed(1)}`).join(' ')}"/>`,
    );
  });
  p.push(
    `<text x="${PAD.l - 4}" y="${PAD.t + 8}" text-anchor="end" class="ax">${f(hi, 0)}</text>`,
  );
  p.push(
    `<text x="${PAD.l - 4}" y="${H - PAD.b}" text-anchor="end" class="ax">${f(lo, 0)}</text>`,
  );
  p.push(`<text x="${PAD.l}" y="${H - 4}" class="ax">${f(0)} s</text>`);
  p.push(
    `<text x="${W - PAD.r}" y="${H - 4}" text-anchor="end" class="ax">${f((t1 - t0) / 1000)} s</text>`,
  );
  const legend = series
    .map(
      (x, i) =>
        `<span style="color:${COLORS[i % COLORS.length]}">&#9632; ${esc(x.label)}</span>`,
    )
    .join(' ');
  return `<h3>${esc(title)} <small>${esc(unit)}</small> ${legend}</h3><svg viewBox="0 0 ${W} ${H}">${p.join('')}</svg>`;
}

function section(name, rec, s, summary) {
  const c = rec.config;
  const pose = c?.pose;
  const ser = (label, y) => ({ label, y });
  const charts = [
    chart(
      '|acc| (shake, busy)',
      'm/s²',
      rec,
      s,
      [ser('|acc|', s.accMag)],
      [
        ...(c
          ? [
              { label: 'shake.peakAccel', v: c.shake.peakAccel },
              { label: 'busy.accel', v: c.busy.accel },
            ]
          : []),
      ],
    ),
    chart(
      'gravity g = accG - acc',
      'm/s²',
      rec,
      s,
      [
        ser('x', s.g.x),
        ser('y', s.g.y),
        ser('z', s.g.z),
        ser('|g|', s.gMag),
        ser('|accG|', s.accGMag),
      ],
      [],
    ),
    chart(
      'pose angle θ from dominant axis',
      'deg',
      rec,
      s,
      [ser('θ', s.theta)],
      [
        ...(pose
          ? [
              { label: 'enterMaxDeg', v: pose.enterMaxDeg },
              { label: 'exitMaxDeg', v: pose.exitMaxDeg },
              { label: 'bottomDownEnterMaxDeg', v: pose.bottomDownEnterMaxDeg },
            ]
          : []),
      ],
    ),
    chart(
      'rotation rate',
      'deg/s',
      rec,
      s,
      [
        ser(
          'x',
          s.omega.map((w) => w.x),
        ),
        ser(
          'y',
          s.omega.map((w) => w.y),
        ),
        ser(
          'z',
          s.omega.map((w) => w.z),
        ),
        ser('|ω|', s.omegaMag),
      ],
      c ? [{ label: 'busy.rotationRate', v: c.busy.rotationRate }] : [],
    ),
    chart(
      `roll angle, ${c?.roll?.maxDurationMs ?? DEFAULT_ROLL_WINDOW_MS} ms window`,
      'deg',
      rec,
      s,
      [ser('∫ω_y', s.rollAngle)],
      c
        ? [
            { label: '+minAngleDeg', v: c.roll.minAngleDeg },
            { label: '-minAngleDeg', v: -c.roll.minAngleDeg },
          ]
        : [],
    ),
    chart(
      'ω_v around vertical',
      'deg/s',
      rec,
      s,
      [ser('ω_v', s.omegaV)],
      c
        ? [
            { label: '+minSpeed', v: c.swing.minSpeed },
            { label: '-minSpeed', v: -c.swing.minSpeed },
          ]
        : [],
    ),
    chart(
      'swing angle (∫ω_v, zeroed when calm)',
      'deg',
      rec,
      s,
      [ser('angle', s.swingAngle)],
      c
        ? [
            { label: '+outDeg', v: c.swing.outDeg },
            { label: '-outDeg', v: -c.swing.outDeg },
            { label: '+centerDeg', v: c.swing.centerDeg },
            { label: '-centerDeg', v: -c.swing.centerDeg },
          ]
        : [],
    ),
    chart(
      'sample interval dt',
      'ms',
      rec,
      s,
      [ser('dt', s.dt)],
      c ? [{ label: 'updateIntervalMs', v: c.sensor.updateIntervalMs }] : [],
    ),
  ];
  return `<section><h2>${esc(name)}</h2><pre>${esc(summary)}</pre>${charts.join('')}</section>`;
}

const STYLE = `
body{font:14px system-ui,sans-serif;margin:16px auto;max-width:1040px;padding:0 8px;background:#fff;color:#222}
h3{margin:14px 0 2px;font-size:13px}small{color:#777}h3 span{margin-left:8px;font-weight:normal}
pre{background:#f4f4f4;padding:8px;overflow:auto;font-size:12px}
svg{width:100%;height:auto;background:#fcfcfc;border:1px solid #ddd}
.band0{fill:#2a6fdb14}.band1{fill:#d9622b14}.step{font-size:9px;fill:#555}
.zero{stroke:#bbb;stroke-width:.5}.thr{stroke:#c00;stroke-width:.7;stroke-dasharray:4 3}
.thrt{font-size:9px;fill:#c00}.ax{font-size:9px;fill:#777}
@media(prefers-color-scheme:dark){body{background:#181818;color:#ddd}pre{background:#252525}
svg{background:#1e1e1e;border-color:#444}.step,.ax{fill:#aaa}.zero{stroke:#555}}`;

// --- main ---

const args = process.argv.slice(2);
let outPath = 'analysis.html';
const files = [];
for (let i = 0; i < args.length; i++) {
  if (args[i] === '-o' || args[i] === '--out') {
    outPath = args[++i];
    if (!outPath) break;
  } else files.push(args[i]);
}
if (!files.length || !outPath) {
  process.stderr.write(
    'Usage: npm run analyze -- [-o out.html] <recording.json...>\n',
  );
  process.exit(1);
}

const sections = [];
for (const file of files) {
  const rec = JSON.parse(readFileSync(file, 'utf8'));
  rec.steps ??= [];
  rec.samples ??= [];
  const s = compute(rec);
  const name = basename(file);
  const summary = summarize(name, rec, s);
  process.stdout.write(summary + '\n\n');
  sections.push(section(name, rec, s, summary));
}
writeFileSync(
  outPath,
  `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Recording analysis</title><style>${STYLE}</style></head><body><h1>Recording analysis</h1>${sections.join('')}</body></html>`,
);
process.stdout.write(`HTML report: ${outPath}\n`);
