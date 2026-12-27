import type { Pixels } from '@/features/cursor/types';

export class PixelAccumulator {
  private pending: Pixels = { x: 0, y: 0 };
  private rest: Pixels = { x: 0, y: 0 };

  add(px: Pixels): void {
    this.pending.x += px.x;
    this.pending.y += px.y;
  }

  // keep: share of the pending px left for later samples
  smooth(keep: number): void {
    this.rest.x += this.pending.x * (1 - keep);
    this.rest.y += this.pending.y * (1 - keep);
    this.pending.x *= keep;
    this.pending.y *= keep;
  }

  take(): Pixels {
    const x = Math.round(this.rest.x) || 0; // || 0 turns -0 into 0
    const y = Math.round(this.rest.y) || 0;
    this.rest.x -= x;
    this.rest.y -= y;
    return { x, y };
  }

  clear(): void {
    this.pending = { x: 0, y: 0 };
    this.rest = { x: 0, y: 0 };
  }
}
