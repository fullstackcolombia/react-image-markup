import type { Shape } from './types';

/** Returns a copy of the shape translated by (dx, dy) image pixels. */
export function moveShape<T extends Shape>(shape: T, dx: number, dy: number): T;
export function moveShape(shape: Shape, dx: number, dy: number): Shape {
  switch (shape.type) {
    case 'arrow':
    case 'line':
      return {
        ...shape,
        x1: shape.x1 + dx,
        y1: shape.y1 + dy,
        x2: shape.x2 + dx,
        y2: shape.y2 + dy,
      };
    case 'pen':
    case 'highlighter':
      return { ...shape, points: shape.points.map(([x, y]) => [x + dx, y + dy]) };
    default:
      return { ...shape, x: shape.x + dx, y: shape.y + dy };
  }
}
