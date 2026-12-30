import { boxFromPoints, normalizeBox } from './geometry';
import { layoutText, type MeasureText } from './text';
import type { Box, Shape } from './types';

/**
 * Geometric bounds of a shape in image pixels, excluding the stroke width.
 * `measure` is only used by text shapes and is injected to keep this module pure.
 */
export function shapeBounds(shape: Shape, measure: MeasureText): Box {
  switch (shape.type) {
    case 'arrow':
    case 'line':
      return boxFromPoints([
        { x: shape.x1, y: shape.y1 },
        { x: shape.x2, y: shape.y2 },
      ]);
    case 'pen':
    case 'highlighter':
      return boxFromPoints(shape.points.map(([x, y]) => ({ x, y })));
    case 'text':
      return layoutText(shape, measure).box;
    case 'step': {
      const radius = shape.size / 2;
      return { x: shape.x - radius, y: shape.y - radius, width: shape.size, height: shape.size };
    }
    default:
      return normalizeBox(shape);
  }
}
