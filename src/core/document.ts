import type { MarkupDocument } from './types';

/** Returns an empty markup document: no shapes, no crop, no rotation. */
export function createDocument(): MarkupDocument {
  return { version: 1, shapes: [], crop: null, rotation: 0 };
}
