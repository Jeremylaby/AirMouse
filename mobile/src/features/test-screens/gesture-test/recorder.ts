import { Platform } from 'react-native';

import type { GestureConfig } from '@/features/gestures/config';
import type { StepRecord, TestRecording } from '@/features/gestures/recording';
import { isSameGesture } from '@/features/gestures/gesture-event';
import type { GestureEvent } from '@/features/gestures/types';
import type { MotionSample } from '@/shared/motion/types';

const RAW = 'Raw';

export class Recorder {
  private active = false;
  private sequence = RAW;
  private samples: MotionSample[] = [];
  private steps: StepRecord[] = [];
  private stepStartT = 0;
  private stepEvents: { gesture: GestureEvent; t: number }[] = [];

  constructor(private readonly config: GestureConfig) {}

  isActive() {
    return this.active;
  }

  start(name: string | null, t: number) {
    this.active = true;
    this.clear(name ?? RAW, t);
  }

  stop(): TestRecording {
    this.active = false;
    return {
      sequence: this.sequence,
      platform: Platform.OS === 'ios' ? 'ios' : 'android',
      recordedAt: new Date().toISOString(),
      config: this.config,
      steps: this.steps,
      samples: this.samples,
    };
  }

  beginSequence(name: string, t: number) {
    if (this.active) this.clear(name, t);
  }

  endSequence() {
    if (!this.active) return;
    this.sequence = RAW;
    this.steps = [];
  }

  addSample(sample: MotionSample) {
    if (this.active) this.samples.push(sample);
  }

  addGesture(gesture: GestureEvent, t: number) {
    if (this.active) this.stepEvents.push({ gesture, t });
  }

  endStep(index: number, expected: GestureEvent | null, endT: number) {
    if (!this.active) return;
    const first = this.stepEvents.find(
      (e) => expected && isSameGesture(e.gesture, expected),
    );
    this.steps.push({
      index,
      expected,
      received: this.stepEvents,
      passedAt: first?.t ?? null,
      startT: this.stepStartT,
      endT,
    });
    this.stepStartT = endT;
    this.stepEvents = [];
  }

  private clear(name: string, t: number) {
    this.sequence = name;
    this.samples = [];
    this.steps = [];
    this.stepStartT = t;
    this.stepEvents = [];
  }
}
