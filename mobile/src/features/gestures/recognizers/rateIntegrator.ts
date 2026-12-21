export class RateIntegrator {
  private prev: { t: number; w: number } | null = null;

  constructor(private readonly maxGapMs: number) {}

  step(t: number, w: number): number {
    const prev = this.prev;
    this.prev = { t, w };
    if (prev === null) return 0;
    const dt = t - prev.t;
    if (dt <= 0 || dt > this.maxGapMs) return 0;
    return ((w + prev.w) / 2) * (dt / 1000);
  }

  reset(): void {
    this.prev = null;
  }
}
