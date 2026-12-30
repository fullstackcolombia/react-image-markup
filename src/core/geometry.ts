import type { Box, LineShape, Point } from './types';

const ARROW_HALF_ANGLE = Math.PI / 6;

/** Turns a box dragged in any direction into one with non-negative width and height. */
export function normalizeBox({ x, y, width, height }: Box): Box {
  return {
    x: width < 0 ? x + width : x,
    y: height < 0 ? y + height : y,
    width: Math.abs(width),
    height: Math.abs(height),
  };
}

export function boxFromPoints(points: readonly Point[]): Box {
  const first = points[0] ?? { x: 0, y: 0 };
  let { x: minX, y: minY } = first;
  let { x: maxX, y: maxY } = first;
  for (const { x, y } of points) {
    minX = Math.min(minX, x);
    minY = Math.min(minY, y);
    maxX = Math.max(maxX, x);
    maxY = Math.max(maxY, y);
  }
  return { x: minX, y: minY, width: maxX - minX, height: maxY - minY };
}

/** Grows (or, with a negative amount, shrinks) a box on every side. */
export function inflateBox({ x, y, width, height }: Box, amount: number): Box {
  return { x: x - amount, y: y - amount, width: width + amount * 2, height: height + amount * 2 };
}

export function isInBox({ x, y }: Point, box: Box): boolean {
  return x >= box.x && x <= box.x + box.width && y >= box.y && y <= box.y + box.height;
}

export function distanceToSegment(p: Point, a: Point, b: Point): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const lengthSquared = dx * dx + dy * dy;
  const t =
    lengthSquared === 0
      ? 0
      : Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / lengthSquared));
  return Math.hypot(p.x - a.x - t * dx, p.y - a.y - t * dy);
}

/** Arrow head triangle, proportional to the stroke width and never longer than the arrow. */
export function arrowHead({ x1, y1, x2, y2, strokeWidth }: LineShape) {
  const angle = Math.atan2(y2 - y1, x2 - x1);
  const side = Math.min(Math.max(10, strokeWidth * 4), Math.hypot(x2 - x1, y2 - y1));
  const wing = (offset: number): Point => ({
    x: x2 - side * Math.cos(angle + offset),
    y: y2 - side * Math.sin(angle + offset),
  });
  const depth = side * Math.cos(ARROW_HALF_ANGLE);
  return {
    tip: { x: x2, y: y2 },
    left: wing(-ARROW_HALF_ANGLE),
    right: wing(ARROW_HALF_ANGLE),
    /** Where the shaft stops so it does not poke through the tip. */
    base: { x: x2 - depth * Math.cos(angle), y: y2 - depth * Math.sin(angle) },
  };
}

export const boxesTouch = (a: Box, b: Box): boolean =>
  a.x <= b.x + b.width && b.x <= a.x + a.width && a.y <= b.y + b.height && b.y <= a.y + a.height;
