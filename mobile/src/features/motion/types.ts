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
