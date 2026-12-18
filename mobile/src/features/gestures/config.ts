// All gesture thresholds and timings. Recognizers get this in the constructor.
// Start values, to be tuned on devices.

export type Trigger = 'once' | 'repeat';

export type GestureConfig = {
  sensor: { updateIntervalMs: number; maxGapMs: number };
  pose: {
    enterMaxDeg: number;
    exitMaxDeg: number;
    bottomDownEnterMaxDeg: number;
    holdMs: number;
  };
  busy: { accel: number; rotationRate: number; calmMs: number };
  shake: {
    trigger: Trigger;
    peakAccel: number;
    minPeaks: number;
    windowMs: number;
    cooldownMs: number;
  };
  flip: { trigger: Trigger; holdDownMs: number; holdUpMs: number };
  roll: {
    trigger: Trigger;
    minIntervalMs: number;
    minAngleDeg: number;
    maxDurationMs: number;
    maxAngleDeg: number;
    stopSpeed: number;
    settleMs: number;
  };
  swing: {
    trigger: Trigger;
    minIntervalMs: number;
    outDeg: number;
    minSpeed: number;
    centerDeg: number;
    recenterCalmSpeed: number;
    recenterCalmMs: number;
    stuckRecenterMs: number;
  };
  sequence: { defaultWithinMs: number };
};

export const gestureConfig: GestureConfig = {
  sensor: {
    updateIntervalMs: 10, // 100 Hz
    maxGapMs: 100, // longer gap between samples: skip rate integration
  },
  pose: {
    enterMaxDeg: 45, // enter pose: deviation from axis ≤ 45° (~7 m/s²)
    exitMaxDeg: 60, // exit only at > 60° (~5 m/s²), hysteresis
    bottomDownEnterMaxDeg: 30, // stricter for bottomDown (~8.5 m/s²)
    holdMs: 200,
  },
  busy: { accel: 8, rotationRate: 400, calmMs: 150 }, // m/s², deg/s
  shake: {
    trigger: 'repeat',
    peakAccel: 12,
    minPeaks: 4,
    windowMs: 800,
    cooldownMs: 1000,
  },
  flip: {
    trigger: 'once',
    // Counted after PoseTracker reports the pose, so the total hold is
    // pose.holdMs + holdDownMs (600 ms). Same for holdUpMs.
    holdDownMs: 400,
    holdUpMs: 300,
  },
  roll: {
    trigger: 'repeat',
    minIntervalMs: 0,
    minAngleDeg: 60,
    maxDurationMs: 500,
    maxAngleDeg: 135, // more in one rotation is a flip, not a roll
    stopSpeed: 20, // deg/s, below this the rotation has stopped
    settleMs: 300, // after the rotation, wait this long for a pose
  },
  swing: {
    trigger: 'repeat',
    minIntervalMs: 0,
    outDeg: 25, // deflection from center
    minSpeed: 150, // deg/s
    centerDeg: 10, // back to center
    recenterCalmSpeed: 20, // deg/s
    recenterCalmMs: 500,
    stuckRecenterMs: 1500,
  },
  sequence: { defaultWithinMs: 1500 },
};
