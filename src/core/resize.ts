import { shapeBounds } from './bounds';
import { normalizeBox } from './geometry';
import type { MeasureText } from './text';
import type { Box, PathShape, Point, Shape, StepShape, TextShape } from './types';

export type HandleId = 'start' | 'end' | 'nw' | 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w';

export type Handle = Point & { id: HandleId };

const MIN_FONT_SIZE = 8;
const MIN_STEP_SIZE = 12;

const CORNERS = ['nw', 'ne', 'se', 'sw'] as const;
const BOX_HANDLES = ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'] as const;

function handlePoint(id: HandleId, box: Box): Point {
  const x = id.includes('w') ? 0 : id.includes('e') ? 1 : 0.5;
  const y = id.includes('n') ? 0 : id.includes('s') ? 1 : 0.5;
  return { x: box.x + box.width * x, y: box.y + box.height * y };
}

/** Drag handles of a shape. Text and step only scale, so they expose corners alone. */
export function getHandles(shape: Shape, measure: MeasureText): Handle[] {
  if (shape.type === 'arrow' || shape.type === 'line') {
    return [
      { id: 'start', x: shape.x1, y: shape.y1 },
      { id: 'end', x: shape.x2, y: shape.y2 },
    ];
  }
  const box = shapeBounds(shape, measure);
  const ids = shape.type === 'text' || shape.type === 'step' ? CORNERS : BOX_HANDLES;
  return ids.map((id) => ({ id, ...handlePoint(id, box) }));
}

/** New box after dragging a handle; width/height turn negative when it crosses the other side. */
function dragBox(box: Box, handle: HandleId, to: Point): Box {
  let left = box.x;
  let top = box.y;
  let right = box.x + box.width;
  let bottom = box.y + box.height;
  if (handle.includes('w')) left = to.x;
  if (handle.includes('e')) right = to.x;
  if (handle.includes('n')) top = to.y;
  if (handle.includes('s')) bottom = to.y;
  return { x: left, y: top, width: right - left, height: bottom - top };
}

/** A negative target size mirrors the stroke, matching what the pointer does. */
function scalePath(shape: PathShape, from: Box, to: Box): PathShape {
  const scaleX = from.width === 0 ? 0 : to.width / from.width;
  const scaleY = from.height === 0 ? 0 : to.height / from.height;
  return {
    ...shape,
    points: shape.points.map(([x, y]) => [
      to.x + (x - from.x) * scaleX,
      to.y + (y - from.y) * scaleY,
    ]),
  };
}

/** Scales the font, keeping the corner opposite to the handle in place. */
function scaleText(shape: TextShape, handle: HandleId, to: Point, measure: MeasureText): TextShape {
  const box = shapeBounds(shape, measure);
  const west = handle.includes('w');
  const north = handle.includes('n');
  const anchor = { x: west ? box.x + box.width : box.x, y: north ? box.y + box.height : box.y };
  const ratio = Math.max(
    (west ? anchor.x - to.x : to.x - anchor.x) / box.width,
    (north ? anchor.y - to.y : to.y - anchor.y) / box.height,
  );
  const scaled = { ...shape, fontSize: Math.max(MIN_FONT_SIZE, shape.fontSize * ratio) };
  const next = shapeBounds(scaled, measure);
  // `x`/`y` is not the image-space corner of turned text, so shift by the difference.
  return {
    ...scaled,
    x: scaled.x + (west ? anchor.x - next.width : anchor.x) - next.x,
    y: scaled.y + (north ? anchor.y - next.height : anchor.y) - next.y,
  };
}

function scaleStep(shape: StepShape, to: Point): StepShape {
  const reach = Math.max(Math.abs(to.x - shape.x), Math.abs(to.y - shape.y));
  return { ...shape, size: Math.max(MIN_STEP_SIZE, reach * 2) };
}

/**
 * Returns the shape with `handle` dragged to `to`. Always pass the shape as it was when the
 * drag started, so that crossing over the opposite side stays consistent.
 */
export function resizeShape(
  shape: Shape,
  handle: HandleId,
  to: Point,
  measure: MeasureText,
): Shape {
  switch (shape.type) {
    case 'arrow':
    case 'line':
      return handle === 'start'
        ? { ...shape, x1: to.x, y1: to.y }
        : { ...shape, x2: to.x, y2: to.y };
    case 'text':
      return scaleText(shape, handle, to, measure);
    case 'step':
      return scaleStep(shape, to);
    case 'pen':
    case 'highlighter': {
      const from = shapeBounds(shape, measure);
      return scalePath(shape, from, dragBox(from, handle, to));
    }
    default:
      return { ...shape, ...normalizeBox(dragBox(shapeBounds(shape, measure), handle, to)) };
  }
}
