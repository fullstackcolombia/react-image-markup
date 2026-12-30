/** Pure side of in-place text editing (IM-08). */
import { contrastColor } from '../../core/render/color';
import { layoutText, type MeasureText } from '../../core/text';
import type { MarkupDocument, Point, Rotation, Size, TextShape } from '../../core/types';
import { addShape, removeShape, replaceShape } from './document-ops';
import { createShapeId } from './draw';
import { fontSizeFor, type StyleSettings, strokeWidthFor } from './style';

/**
 * An empty text shape whose first line is vertically centered on `at`. On a rotated view it gets
 * the opposite angle, so that it reads upright.
 */
export function newTextShape(
  at: Point,
  style: StyleSettings,
  rotation: Rotation,
  image: Size,
): TextShape {
  const fontSize = fontSizeFor(style.width, image);
  const angle = ((360 - rotation) % 360) as Rotation;
  const radians = (angle * Math.PI) / 180;
  const inset = fontSize * 0.25;
  const middle = inset + (fontSize * 1.25) / 2;
  return {
    id: createShapeId(),
    type: 'text',
    x: at.x - (inset * Math.cos(radians) - middle * Math.sin(radians)),
    y: at.y - (inset * Math.sin(radians) + middle * Math.cos(radians)),
    text: '',
    stroke: style.color,
    strokeWidth: strokeWidthFor(style.width, 'text', image),
    opacity: 1,
    fontSize,
    background: style.fill ? contrastColor(style.color) : null,
    ...(angle && { angle }),
  };
}

/** The document after writing `shape`; blank text is never stored and removes an existing one. */
export function applyText(doc: MarkupDocument, shape: TextShape, isNew: boolean): MarkupDocument {
  const text = shape.text.trimEnd();
  if (!text.trim()) return isNew ? doc : removeShape(doc, shape.id);
  return (isNew ? addShape : replaceShape)(doc, { ...shape, text });
}

/** Box of the text being typed, in its own unscaled frame, with room for the caret. */
export function textFrame(shape: TextShape, measure: MeasureText) {
  const layout = layoutText(shape, measure);
  return { ...layout, width: layout.width + shape.fontSize };
}
