import { swingLeftSign } from '@/features/gestures/signs';

// Cursor sign conventions in one place. Not verified on devices yet.
// If the cursor moves the wrong way, flip it here (invertX/invertY in the
// config are user settings, not fixes for wrong signs).

// Yaw: the same rotation as swing (ω·ĝ), so it follows gestures/signs.ts.
export const yawRightSign: 1 | -1 = swingLeftSign === 1 ? -1 : 1;

// Pitch: positive rotation around the phone X axis (right-hand rule) turns
// the top edge toward the screen side. That lifts the pointing direction
// both when the phone is held flat (top points) and upright (back points).
export const pitchUpSign: 1 | -1 = 1;
