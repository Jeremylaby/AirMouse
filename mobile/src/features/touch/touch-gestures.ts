import type { TouchConfig } from '@/features/touch/config';
import type {
  SwipeDirection,
  SwipeEvent,
  TouchPoint,
} from '@/features/touch/types';
import type { MouseCommand } from '@/shared/host/types';

type TouchOutputs = {
  onMouse: (command: MouseCommand) => void;
  onSwipe: (swipe: SwipeEvent) => void;
};

// ignored: nothing more happens until the last finger is up
type Phase = 'idle' | 'oneFinger' | 'twoFingers' | 'drag' | 'ignored';

function distance(from: TouchPoint, to: TouchPoint): number {
  return Math.hypot(to.x - from.x, to.y - from.y);
}

// screen y grows down
function swipeDirection(from: TouchPoint, to: TouchPoint): SwipeDirection {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  if (Math.abs(dx) > Math.abs(dy)) return dx > 0 ? 'right' : 'left';
  return dy > 0 ? 'down' : 'up';
}

// Every method takes all fingers that are on the surface after the change.
export class TouchGestures {
  private phase: Phase = 'idle';
  private frozen = false;
  private starts = new Map<string, TouchPoint>();
  private timer: ReturnType<typeof setTimeout> | null = null;

  constructor(
    private readonly config: TouchConfig,
    private readonly outputs: TouchOutputs,
  ) {}

  fingerDown(touches: TouchPoint[]): void {
    if (touches.length === 1) this.startOneFinger(touches);
    else if (this.phase !== 'drag') this.addFinger(touches);
  }

  fingersMoved(touches: TouchPoint[]): void {
    if (this.phase !== 'oneFinger' && this.phase !== 'twoFingers') return;
    for (const touch of touches) {
      const start = this.starts.get(touch.id);
      if (!start || distance(start, touch) < this.config.swipeMinDistance)
        continue;
      this.leavePlace(start, touch);
      return;
    }
  }

  fingerUp(touches: TouchPoint[]): void {
    if (this.phase === 'drag' && !this.isDragFingerDown(touches))
      this.endDrag();
    if (touches.length === 0) this.endTouch();
  }

  // releases a held button, drops the rest
  cancel(): void {
    const wasDragging = this.phase === 'drag';
    this.reset();
    if (wasDragging) this.outputs.onMouse({ type: 'release', button: 'left' });
  }

  // true from finger down until release or until it turns into a hold
  isCursorFrozen(): boolean {
    return this.frozen;
  }

  private startOneFinger(touches: TouchPoint[]): void {
    this.cancel(); // the previous finger up may have been lost
    this.frozen = true;
    this.phase = 'oneFinger';
    this.trackStarts(touches);
    this.startTimer(() => this.startDrag());
  }

  private addFinger(touches: TouchPoint[]): void {
    this.frozen = true;
    const canBeTap = this.phase === 'idle' || this.phase === 'oneFinger';
    if (touches.length === 2 && canBeTap) this.startTwoFingers(touches);
    else this.ignoreTouch();
  }

  private startTwoFingers(touches: TouchPoint[]): void {
    this.phase = 'twoFingers';
    this.trackStarts(touches);
    this.startTimer(() => this.ignoreTouch());
  }

  private leavePlace(start: TouchPoint, touch: TouchPoint): void {
    const isSwipe = this.phase === 'oneFinger';
    this.ignoreTouch();
    if (isSwipe)
      this.outputs.onSwipe({
        type: 'swipe',
        direction: swipeDirection(start, touch),
      });
  }

  private startDrag(): void {
    this.phase = 'drag';
    this.frozen = false;
    this.outputs.onMouse({ type: 'press', button: 'left' });
  }

  private isDragFingerDown(touches: TouchPoint[]): boolean {
    return touches.some((touch) => this.starts.has(touch.id));
  }

  private endDrag(): void {
    this.ignoreTouch();
    this.outputs.onMouse({ type: 'release', button: 'left' });
  }

  private endTouch(): void {
    const { phase } = this;
    this.reset();
    if (phase === 'oneFinger')
      this.outputs.onMouse({ type: 'click', button: 'left' });
    if (phase === 'twoFingers')
      this.outputs.onMouse({ type: 'click', button: 'right' });
  }

  private ignoreTouch(): void {
    this.clearTimer();
    this.phase = 'ignored';
  }

  private reset(): void {
    this.clearTimer();
    this.phase = 'idle';
    this.frozen = false;
    this.starts.clear();
  }

  // a finger that is already down keeps its start
  private trackStarts(touches: TouchPoint[]): void {
    for (const touch of touches)
      if (!this.starts.has(touch.id)) this.starts.set(touch.id, touch);
  }

  private startTimer(onEnd: () => void): void {
    this.clearTimer();
    this.timer = setTimeout(onEnd, this.config.holdMs);
  }

  private clearTimer(): void {
    if (this.timer !== null) clearTimeout(this.timer);
    this.timer = null;
  }
}
