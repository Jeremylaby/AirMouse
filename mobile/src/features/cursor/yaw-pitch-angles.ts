import type { Angles, Rates } from '@/features/cursor/types';
import { RateToAngle } from '@/features/motion/rate-to-angle';

export class YawPitchAngles {
  private readonly yaw: RateToAngle;
  private readonly pitch: RateToAngle;

  constructor(maxGapMs: number) {
    this.yaw = new RateToAngle(maxGapMs);
    this.pitch = new RateToAngle(maxGapMs);
  }

  step(t: number, rates: Rates): Angles {
    return {
      yaw: this.yaw.step(t, rates.yaw),
      pitch: this.pitch.step(t, rates.pitch),
    };
  }

  restart(t: number, rates: Rates): void {
    this.reset();
    this.step(t, rates);
  }

  reset(): void {
    this.yaw.reset();
    this.pitch.reset();
  }
}
