import type { CursorCommand } from '@/features/cursor/types';

const LOG_SIZE = 5;

export type LogEntry =
  { type: 'center' } | { type: 'move'; dx: number; dy: number; n: number };

export function formatEntry(e: LogEntry) {
  if (e.type === 'center') return 'center';
  const count = e.n > 1 ? ` (x${e.n})` : '';
  return `move dx=${e.dx.toFixed(1)} dy=${e.dy.toFixed(1)}${count}`;
}

export function addToLog(
  log: LogEntry[],
  c: CursorCommand,
  merge: boolean,
): LogEntry[] {
  if (c.type === 'center') return [c, ...log].slice(0, LOG_SIZE);
  if (c.dx === 0 && c.dy === 0) return log;
  const [first, ...rest] = log;
  if (merge && first?.type === 'move') {
    return [
      {
        type: 'move',
        dx: first.dx + c.dx,
        dy: first.dy + c.dy,
        n: first.n + 1,
      },
      ...rest,
    ];
  }
  const entry: LogEntry = { type: 'move', dx: c.dx, dy: c.dy, n: 1 };
  return [entry, ...log].slice(0, LOG_SIZE);
}
