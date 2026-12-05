import type { GestureConfig } from '@/features/gestures/config';
import type {
  GestureEvent,
  GestureRecognizer,
} from '@/features/gestures/types';
import type { MotionSample, Pose } from '@/features/motion/types';

// Flip from the pose stream. Hold times count from when PoseTracker
// reports the pose (which itself needs pose.holdMs).
// - flipDown: faceDown held holdDownMs. 'once': only after faceUp, so
//   holding face down or tremor never re-emits. 'repeat': also after any
//   other (non-'between') pose.
// - flipUp: faceUp held holdUpMs after faceDown, once per return.
// Starting face down (no faceUp before) emits nothing until flipUp.
export class FlipRecognizer implements GestureRecognizer {
  private pose: Pose = 'between';
  private since = 0;
  private handled = false; // current pose stint already processed
  private face: 'up' | 'down' | null = null; // last confirmed face
  private leftDown = false; // other real pose seen since last faceDown

  constructor(private readonly config: GestureConfig['flip']) {}

  update(s: MotionSample, pose: Pose): GestureEvent | null {
    if (pose !== this.pose) {
      this.pose = pose;
      this.since = s.t;
      this.handled = false;
      if (pose !== 'faceDown' && pose !== 'between') this.leftDown = true;
    }
    if (this.handled) return null;
    const held = s.t - this.since;

    if (pose === 'faceDown' && held >= this.config.holdDownMs) {
      this.handled = true;
      const emit =
        this.face === 'up' ||
        (this.config.trigger === 'repeat' && this.leftDown);
      this.face = 'down';
      this.leftDown = false;
      return emit ? { type: 'flipDown' } : null;
    }
    if (pose === 'faceUp' && held >= this.config.holdUpMs) {
      this.handled = true;
      const emit = this.face === 'down';
      this.face = 'up';
      return emit ? { type: 'flipUp' } : null;
    }
    return null;
  }

  // A flip is pending while a face pose is held but not confirmed yet.
  isBusy(): boolean {
    return (
      !this.handled && (this.pose === 'faceDown' || this.pose === 'faceUp')
    );
  }

  reset(): void {
    this.pose = 'between';
    this.handled = false;
    this.face = null;
    this.leftDown = false;
  }
}
