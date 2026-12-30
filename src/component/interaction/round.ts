/** Keeps the saved JSON readable: geometry is stored with two decimals. */
import type { Shape } from '../../core/types';

/** `|| 0` removes `-0`, which would not survive a JSON round trip of a controlled value. */
const round = (value: number) => Math.round(value * 100) / 100 || 0;

export function roundShape(shape: Shape): Shape {
  const entries = Object.entries(shape).map(([key, value]) => [
    key,
    typeof value === 'number' ? round(value) : value,
  ]);
  const next = Object.fromEntries(entries) as Shape;
  if (next.type === 'pen' || next.type === 'highlighter') {
    next.points = next.points.map(([x, y]) => [round(x), round(y)]);
  }
  return next;
}
