/** What a single pointer drag does, decided on pointer down (IM-06, IM-07). */
import { findShapeAt } from '../../core/hit-test';
import { moveShape } from '../../core/move';
import { type HandleId, resizeShape } from '../../core/resize';
import type { MeasureText } from '../../core/text';
import type { MarkupDocument, Point, Shape, ToolId } from '../../core/types';
import { nextStepValue, snapAngle, startShape, updateShape } from './draw';
import { handleAt } from './select';
import { type StyleSettings, stepSizeFor, strokeWidthFor } from './style';

export type Gesture =
  | { kind: 'draw'; start: Point; shape: Shape }
  /** A click of the text tool on empty space: writing starts when the pointer is released. */
  | { kind: 'write'; start: Point }
  | { kind: 'move'; start: Point; original: Shape; shape: Shape }
  | { kind: 'resize'; handle: HandleId; original: Shape; shape: Shape };

interface Context {
  doc: MarkupDocument;
  tool: ToolId;
  style: StyleSettings;
  selected: Shape | null;
  zoom: number;
  imageSize: { width: number; height: number };
  measure: MeasureText;
}

/** Finger-sized slack, in screen pixels, around thin shapes. */
const HIT_TOLERANCE = 8;

export function startGesture(at: Point, context: Context): Gesture | null {
  const { doc, tool, style, selected, zoom, measure, imageSize } = context;
  const handle = selected && handleAt(selected, at, zoom, measure);
  if (selected && handle) {
    return { kind: 'resize', handle, original: selected, shape: selected };
  }
  if (tool === 'crop') return null;
  if (tool === 'select' || tool === 'text') {
    const hit = findShapeAt(doc.shapes, at, HIT_TOLERANCE / zoom, measure);
    if (hit && (tool === 'select' || hit.type === 'text')) {
      return { kind: 'move', start: at, original: hit, shape: hit };
    }
    return tool === 'text' ? { kind: 'write', start: at } : null;
  }
  const shape = startShape(tool, at, {
    ...style,
    strokeWidth: strokeWidthFor(style.width, tool, imageSize),
    step: { size: stepSizeFor(style.width, imageSize), value: nextStepValue(doc.shapes) },
  });
  return { kind: 'draw', start: at, shape };
}

export function updateGesture(
  gesture: Gesture,
  points: readonly Point[],
  constrain: boolean,
  measure: MeasureText,
): Gesture {
  const last = points[points.length - 1];
  if (!last || gesture.kind === 'write') return gesture;
  if (gesture.kind === 'draw') {
    return { ...gesture, shape: updateShape(gesture.shape, gesture.start, points, constrain) };
  }
  if (gesture.kind === 'move') {
    const { start, original } = gesture;
    return { ...gesture, shape: moveShape(original, last.x - start.x, last.y - start.y) };
  }
  const { original, handle } = gesture;
  let to = last;
  if (constrain && (original.type === 'arrow' || original.type === 'line')) {
    const fixed =
      handle === 'start' ? { x: original.x2, y: original.y2 } : { x: original.x1, y: original.y1 };
    to = snapAngle(fixed, last);
  }
  return { ...gesture, shape: resizeShape(original, handle, to, measure) };
}
