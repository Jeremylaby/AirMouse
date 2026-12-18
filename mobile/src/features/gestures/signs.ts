import type { Pose, Vec3 } from '@/features/motion/types';

// All axis sign conventions in one place. If a pose or direction comes out
// mirrored, flip it here.
//
// Verified on Android recordings (2026-12-18), iOS not yet: gravity
// g = accG - acc points DOWN in phone axes (+X right edge, +Y top edge,
// +Z out of the screen; expo-sensors sends accG = accelerometer - 2·gravity),
// rotation rates follow the right-hand rule around those axes.

export type Axis = keyof Vec3;

// Pose = which phone axis gravity runs along and with which sign.
export const poseAxes: Record<
  Exclude<Pose, 'between'>,
  { axis: Axis; sign: 1 | -1 }
> = {
  faceUp: { axis: 'z', sign: -1 }, // screen up
  faceDown: { axis: 'z', sign: 1 },
  onSideLeft: { axis: 'x', sign: -1 }, // left edge down, right edge up
  onSideRight: { axis: 'x', sign: 1 },
  bottomDown: { axis: 'y', sign: -1 }, // upright, top edge up
  topDown: { axis: 'y', sign: 1 },
};

// Roll: positive Y rotation rate tips the right edge down.
export const rollRightSign: 1 | -1 = 1;

// Swing: ω·ĝ with ĝ pointing down. Turning the top of the phone left is
// counter-clockwise seen from above, i.e. negative around "down".
export const swingLeftSign: 1 | -1 = -1;
