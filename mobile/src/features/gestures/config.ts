export type GestureTrigger = 'once' | 'repeat';

export type GestureConfig = {
  pose: {
    enterMaxDeg: number;
    exitMaxDeg: number;
    bottomDownEnterMaxDeg: number;
    holdMs: number;
  };
  busy: {
    accel: number;
    rotationRate: number;
    maxTiltDeg: number;
    calmMs: number;
  };
  shake: {
    trigger: GestureTrigger;
    peakAccel: number;
    minPeaks: number;
    windowMs: number;
    cooldownMs: number;
  };
  flip: { trigger: GestureTrigger; holdDownMs: number; holdUpMs: number };
  roll: {
    trigger: GestureTrigger;
    minIntervalMs: number;
    minAngleDeg: number;
    maxDurationMs: number;
    maxAngleDeg: number;
    stopSpeed: number;
    settleMs: number;
  };
  swing: {
    trigger: GestureTrigger;
    minIntervalMs: number;
    outDeg: number;
    minSpeed: number;
    centerDeg: number;
    recenterCalmSpeed: number;
    recenterCalmMs: number;
    stuckRecenterMs: number;
  };
};

export const gestureConfig: GestureConfig = {
  pose: {
    enterMaxDeg: 45,
    exitMaxDeg: 60,
    bottomDownEnterMaxDeg: 30,
    holdMs: 200,
  },
  busy: {
    accel: 8, // m/s²
    rotationRate: 300, // deg/s
    maxTiltDeg: 75, // from screen up, past it the phone is not pointing
    calmMs: 150,
  },
  shake: {
    trigger: 'repeat',
    peakAccel: 12,
    minPeaks: 4,
    windowMs: 800,
    cooldownMs: 1000,
  },
  flip: {
    trigger: 'once',
    // added to pose.holdMs
    holdDownMs: 400,
    holdUpMs: 300,
  },
  roll: {
    trigger: 'repeat',
    minIntervalMs: 0,
    minAngleDeg: 60,
    maxDurationMs: 500,
    maxAngleDeg: 135, // more is a flip
    stopSpeed: 20, // deg/s
    settleMs: 300,
  },
  swing: {
    trigger: 'repeat',
    minIntervalMs: 0,
    outDeg: 25,
    minSpeed: 150, // deg/s
    centerDeg: 10,
    recenterCalmSpeed: 20, // deg/s
    recenterCalmMs: 500,
    stuckRecenterMs: 1500,
  },
};
