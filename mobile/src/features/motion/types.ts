export type Vec3 = { x: number; y: number; z: number };

export type MotionSample = {
  t: number; // ms
  acc: Vec3; // linear acceleration, m/s², without gravity
  accG: Vec3; // acceleration including gravity, m/s²
  rotRate: { alpha: number; beta: number; gamma: number }; // deg/s, raw Expo fields
};

export type Pose =
  | 'faceUp'
  | 'faceDown'
  | 'onSideLeft'
  | 'onSideRight'
  | 'bottomDown'
  | 'topDown'
  | 'between';

// The OS gravity estimate is gyro-aided, so it stays stable during swings, unlike raw accG.
export function gravity(s: MotionSample): Vec3 {
  return {
    x: s.accG.x - s.acc.x,
    y: s.accG.y - s.acc.y,
    z: s.accG.z - s.acc.z,
  };
}

// Rotation rate around the phone X, Y, Z axes, deg/s (right-hand rule).
// Expo: alpha = X, beta = Y, gamma = Z. Verified on Android recordings
// (roll around the long axis shows in beta, yaw on the side in alpha).
export function rotationRate(s: MotionSample): Vec3 {
  return { x: s.rotRate.alpha, y: s.rotRate.beta, z: s.rotRate.gamma };
}

export function length(v: Vec3): number {
  return Math.sqrt(v.x * v.x + v.y * v.y + v.z * v.z);
}

export function dot(a: Vec3, b: Vec3): number {
  return a.x * b.x + a.y * b.y + a.z * b.z;
}
