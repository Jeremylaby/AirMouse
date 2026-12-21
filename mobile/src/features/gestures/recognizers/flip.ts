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
    if (this.handled || (pose !== 'faceDown' && pose !== 'faceUp')) return null;
    const { holdDownMs, holdUpMs } = this.config;
    if (s.t - this.since < (pose === 'faceDown' ? holdDownMs : holdUpMs))
      return null;

    const event = this.pendingEvent();
    this.handled = true;
    this.face = pose === 'faceDown' ? 'down' : 'up';
    if (pose === 'faceDown') this.leftDown = false;
    return event;
  }

  // Busy only while a held face pose will emit once its hold time passes.
  isBusy(): boolean {
    return this.pendingEvent() !== null;
  }

  reset(): void {
    this.pose = 'between';
    this.handled = false;
    this.face = null;
    this.leftDown = false;
  }

  // Event the current pose stint will emit after its hold time, if any.
  private pendingEvent(): GestureEvent | null {
    if (this.handled) return null;
    if (this.pose === 'faceDown')
      return this.face === 'up' ||
        (this.config.trigger === 'repeat' && this.leftDown)
        ? { type: 'flip', direction: 'down' }
        : null;
    if (this.pose === 'faceUp' && this.face === 'down')
      return { type: 'flip', direction: 'up' };
    return null;
  }
}
