/** Immutable edits over the document's shapes (IM-07). */
import { moveShape } from '../../core/move';
import type { MarkupDocument, Shape } from '../../core/types';
import { createShapeId } from './draw';
import { roundShape } from './round';

const withShapes = (doc: MarkupDocument, shapes: Shape[]): MarkupDocument => ({ ...doc, shapes });

export const addShape = (doc: MarkupDocument, shape: Shape) =>
  withShapes(doc, [...doc.shapes, roundShape(shape)]);

export const replaceShape = (doc: MarkupDocument, shape: Shape) =>
  withShapes(
    doc,
    doc.shapes.map((item) => (item.id === shape.id ? roundShape(shape) : item)),
  );

export const removeShape = (doc: MarkupDocument, id: string) =>
  withShapes(
    doc,
    doc.shapes.filter((item) => item.id !== id),
  );

export function bringToFront(doc: MarkupDocument, id: string): MarkupDocument {
  const shape = doc.shapes.find((item) => item.id === id);
  return shape ? addShape(removeShape(doc, id), shape) : doc;
}

export function duplicateShape(doc: MarkupDocument, shape: Shape, offset: number) {
  const copy = { ...moveShape(shape, offset, offset), id: createShapeId() };
  return { doc: addShape(doc, copy), id: copy.id };
}

export const clearShapes = (doc: MarkupDocument) => withShapes(doc, []);
