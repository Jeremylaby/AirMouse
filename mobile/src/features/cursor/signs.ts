import { swingLeftSign } from '@/features/gestures/signs';

// same rotation as swing
export const yawRightSign: 1 | -1 = swingLeftSign === 1 ? -1 : 1;

export const pitchUpSign: 1 | -1 = 1;
