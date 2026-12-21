export type Vec3 = { x: number; y: number; z: number };

export type MotionSample = {
  t: number; // ms
  acc: Vec3; // m/s², without gravity
  accG: Vec3; // m/s², with gravity
  rotRate: { alpha: number; beta: number; gamma: number }; // deg/s
};
