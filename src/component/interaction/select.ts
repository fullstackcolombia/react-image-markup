/** Hit testing of the selection handles (IM-07). Distances are screen pixels / `zoom`. */
import { shapeBounds } from '../../core/bounds';
import { distanceToSegment } from '../../core/geometry';
import { getHandles, type Handle, type HandleId } from '../../core/resize';
import type { MeasureText } from '../../core/text';
import type { Point, Shape } from '../../core/types';

/** Half of the 28px touch target of a handle. */
const HANDLE_RADIUS = 14;
/** Below this on-screen size the handles would cover the body and make it impossible to move. */
const SMALL_SHAPE = 40;

/** On-screen side length under which its middle handle would crowd the corners. */
const SHORT_SIDE = 72;

/** The handles worth showing (and hitting) at this zoom. */
export function visibleHandles(shape: Shape, zoom: number, measure: MeasureText): Handle[] {
  const handles = getHandles(shape, measure);
  if (shape.type === 'arrow' || shape.type === 'line') return handles;
  const { width, height } = shapeBounds(shape, measure);
  return handles.filter(({ id }) => {
    if (id === 'n' || id === 's') return width * zoom >= SHORT_SIDE;
    if (id === 'e' || id === 'w') return height * zoom >= SHORT_SIDE;
    return true;
  });
}

function isOnSmallBody(shape: Shape, at: Point, zoom: number, measure: MeasureText): boolean {
  if (shape.type === 'arrow' || shape.type === 'line') {
    const start = { x: shape.x1, y: shape.y1 };
    const end = { x: shape.x2, y: shape.y2 };
    const length = Math.hypot(end.x - start.x, end.y - start.y);
    return length * zoom < SMALL_SHAPE && distanceToSegment(at, start, end) * zoom < 6;
  }
  const { x, y, width, height } = shapeBounds(shape, measure);
  const small = Math.min(width, height) * zoom < SMALL_SHAPE;
  return small && at.x > x && at.x < x + width && at.y > y && at.y < y + height;
}

export function handleAt(
  shape: Shape,
  at: Point,
  zoom: number,
  measure: MeasureText,
): HandleId | null {
  let best: { id: HandleId; distance: number } | null = null;
  for (const handle of visibleHandles(shape, zoom, measure)) {
    const distance = Math.hypot(handle.x - at.x, handle.y - at.y) * zoom;
    if (distance <= HANDLE_RADIUS && (!best || distance < best.distance)) {
      best = { id: handle.id, distance };
    }
  }
  if (!best || (best.distance > 6 && isOnSmallBody(shape, at, zoom, measure))) return null;
  return best.id;
}
