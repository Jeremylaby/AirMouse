export class RateToAngle {
  private prev: { t: number; rate: number } | null = null;

  constructor(private readonly maxGapMs: number) {}

  step(t: number, rate: number): number {
    const prev = this.prev;
    this.prev = { t, rate };
    if (prev === null) return 0;
    const dt = t - prev.t;
    if (dt <= 0 || dt > this.maxGapMs) return 0;
    return ((rate + prev.rate) / 2) * (dt / 1000);
  }

  reset(): void {
    this.prev = null;
  }
}
