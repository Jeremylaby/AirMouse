import type { GestureConfig } from '@/features/gestures/config';
import type {
  GestureEvent,
  GestureRecognizer,
  Pose,
} from '@/features/gestures/types';
import type { MotionSample } from '@/shared/motion/types';

// The phone was lying with the screen up and now stands on its bottom edge.
export class BottomDownRecognizer implements GestureRecognizer {
  private pose: Pose = 'between';
  private lastFace: Pose = 'between';
  private standingSince: number | null = null;

  constructor(private readonly config: GestureConfig['bottomDown']) {}

  update(s: MotionSample, pose: Pose): GestureEvent | null {
    if (pose !== this.pose) this.changePose(pose, s.t);
    if (this.standingSince === null) return null;
    if (s.t - this.standingSince < this.config.holdMs) return null;
    this.standingSince = null;
    return { type: 'bottomDown' };
  }

  isBusy(): boolean {
    return this.standingSince !== null;
  }

  reset(): void {
    this.pose = 'between';
    this.lastFace = 'between';
    this.standingSince = null;
  }

  private changePose(pose: Pose, t: number): void {
    const stoodUp = pose === 'bottomDown' && this.lastFace === 'faceUp';
    this.standingSince = stoodUp ? t : null;
    this.pose = pose;
    if (pose !== 'between') this.lastFace = pose;
  }
}
