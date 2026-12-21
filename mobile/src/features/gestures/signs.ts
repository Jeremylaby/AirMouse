import type { Pose } from '@/features/gestures/types';
import type { Vec3 } from '@/features/motion/types';

type Axis = keyof Vec3;

export const poseAxes: Record<
  Exclude<Pose, 'between'>,
  { axis: Axis; sign: 1 | -1 }
> = {
  faceUp: { axis: 'z', sign: -1 },
  faceDown: { axis: 'z', sign: 1 },
  onSideLeft: { axis: 'x', sign: -1 },
  onSideRight: { axis: 'x', sign: 1 },
  bottomDown: { axis: 'y', sign: -1 },
  topDown: { axis: 'y', sign: 1 },
};

export const rollRightSign: 1 | -1 = 1;

export const swingLeftSign: 1 | -1 = -1;
