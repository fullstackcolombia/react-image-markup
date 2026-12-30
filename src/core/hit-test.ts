import { shapeBounds } from './bounds';
import { arrowHead, distanceToSegment, inflateBox, isInBox, normalizeBox } from './geometry';
import { paintOrder } from './paint-order';
import type { MeasureText } from './text';
import type { Box, BoxShape, LineShape, PathShape, Point, Shape } from './types';

function hitLine(shape: LineShape, point: Point, reach: number): boolean {
  const start = { x: shape.x1, y: shape.y1 };
  const end = { x: shape.x2, y: shape.y2 };
  if (distanceToSegment(point, start, end) <= reach) return true;
  if (shape.type !== 'arrow') return false;
  const { tip, left, right } = arrowHead(shape);
  return (
    distanceToSegment(point, tip, left) <= reach || distanceToSegment(point, tip, right) <= reach
  );
}

function hitPath({ points }: PathShape, point: Point, reach: number): boolean {
  return points.some(([x, y], index) => {
    const [nextX, nextY] = points[index + 1] ?? [x, y];
    return distanceToSegment(point, { x, y }, { x: nextX, y: nextY }) <= reach;
  });
}

function isInEllipse({ x, y }: Point, box: Box): boolean {
  if (box.width <= 0 || box.height <= 0) return false;
  const rx = box.width / 2;
  const ry = box.height / 2;
  return ((x - box.x - rx) / rx) ** 2 + ((y - box.y - ry) / ry) ** 2 <= 1;
}

/** Unfilled shapes are only hit on their outline, so shapes underneath stay clickable. */
function hitBox(shape: BoxShape, point: Point, reach: number): boolean {
  const contains = shape.type === 'rect' ? isInBox : isInEllipse;
  const box = normalizeBox(shape);
  if (!contains(point, inflateBox(box, reach))) return false;
  if (shape.fill !== null) return true;
  const hole = inflateBox(box, -reach);
  return hole.width <= 0 || hole.height <= 0 || !contains(point, hole);
}

/** True when `point` touches the shape. `tolerance` is in image pixels. */
export function hitTest(
  shape: Shape,
  point: Point,
  tolerance: number,
  measure: MeasureText,
): boolean {
  const reach = shape.strokeWidth / 2 + tolerance;
  switch (shape.type) {
    case 'arrow':
    case 'line':
      return hitLine(shape, point, reach);
    case 'pen':
    case 'highlighter':
      return hitPath(shape, point, reach);
    case 'rect':
    case 'ellipse':
      return hitBox(shape, point, reach);
    case 'step':
      return Math.hypot(point.x - shape.x, point.y - shape.y) <= shape.size / 2 + tolerance;
    default:
      return isInBox(point, inflateBox(shapeBounds(shape, measure), tolerance));
  }
}

/** The shape painted on top at `point`, or `null`. */
export function findShapeAt(
  shapes: readonly Shape[],
  point: Point,
  tolerance: number,
  measure: MeasureText,
): Shape | null {
  const topDown = paintOrder(shapes).reverse();
  return topDown.find((shape) => hitTest(shape, point, tolerance, measure)) ?? null;
}
