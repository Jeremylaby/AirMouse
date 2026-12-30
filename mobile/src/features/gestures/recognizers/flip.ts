import type { GestureConfig } from '@/features/gestures/config';
import type {
  GestureEvent,
  GestureRecognizer,
  Pose,
} from '@/features/gestures/types';
import type { MotionSample } from '@/shared/motion/types';

export class FlipRecognizer implements GestureRecognizer {
  private pose: Pose = 'between';
  private since = 0;
  private handled = false;
  private face: 'up' | 'down' | null = null;
  private leftDown = false;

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

  // also the whole time between a flip down and a flip up
  isBusy(): boolean {
    return this.face === 'down' || this.pendingEvent() !== null;
  }

  reset(): void {
    this.pose = 'between';
    this.handled = false;
    this.face = null;
    this.leftDown = false;
  }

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
