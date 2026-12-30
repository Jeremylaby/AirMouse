import { gestureActionConfig } from '@/features/actions/config';
import { ActionFilter } from '@/features/actions/action-filter';
import { GestureActionMapper } from '@/features/actions/gesture-action-mapper';
import { ShortcutResolver } from '@/features/actions/shortcut-resolver';
import type { AppAction, HostAction } from '@/features/actions/types';
import { createCursorController } from '@/features/cursor/controller';
import type { GestureEvent } from '@/features/gestures/types';
import { touchConfig } from '@/features/touch/config';
import { TouchGestures } from '@/features/touch/touch-gestures';
import type { TouchPoint } from '@/features/touch/types';
import type { HostOs, HostOutput } from '@/shared/host/types';
import type { MotionSample } from '@/shared/motion/types';

// Turns motion and touches into commands for one host.
export class MouseSession {
  private readonly cursor = createCursorController();
  private readonly mapper = new GestureActionMapper(gestureActionConfig);
  private readonly shortcuts = new ShortcutResolver();
  private readonly touch: TouchGestures;

  constructor(private readonly output: HostOutput) {
    this.touch = new TouchGestures(touchConfig, {
      onMouse: (command) => output.sendMouse(command),
      onSwipe: (swipe) => this.mapper.swipe(swipe),
    });
    const filter = new ActionFilter({
      onAppAction: (action) => this.runAppAction(action),
      onHostAction: (action) => this.sendShortcut(action),
    });
    this.mapper.subscribe((action) => filter.route(action));
  }

  motionSample(
    sample: MotionSample,
    gestures: GestureEvent[],
    busy: boolean,
  ): void {
    this.moveCursor(sample, gestures, busy);
    for (const gesture of gestures) this.mapper.motionGesture(gesture);
  }

  fingerDown(touches: TouchPoint[]): void {
    this.touch.fingerDown(touches);
  }

  fingersMoved(touches: TouchPoint[]): void {
    this.touch.fingersMoved(touches);
  }

  fingerUp(touches: TouchPoint[]): void {
    this.touch.fingerUp(touches);
  }

  cancelTouch(): void {
    this.touch.cancel();
  }

  setHostOs(os: HostOs | null): void {
    this.shortcuts.setHostOs(os);
  }

  // releases a held button and drops everything still pending
  reset(): void {
    this.touch.cancel();
    this.mapper.reset();
    this.cursor.reset();
  }

  private moveCursor(
    sample: MotionSample,
    gestures: GestureEvent[],
    busy: boolean,
  ): void {
    if (this.touch.isCursorFrozen()) {
      // forgets the motion, so the cursor does not jump when the freeze ends
      this.cursor.reset();
      return;
    }
    for (const command of this.cursor.update(sample, { gestures, busy })) {
      // a relative mouse cannot place the cursor, so 'center' is skipped
      if (command.type === 'move') this.output.sendMouse(command);
    }
  }

  private runAppAction(action: AppAction): void {
    switch (action) {
      case 'recenter':
        this.cursor.reset();
    }
  }

  private sendShortcut(action: HostAction): void {
    const keys = this.shortcuts.resolve(action);
    if (keys) this.output.sendKeys(keys);
  }
}
