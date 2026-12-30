/** Pure creation and update of the shape being drawn (IM-06). */
import type { Point, Shape } from '../../core/types';
import { type DrawTool, fillFor } from './style';

export interface NewShapeStyle {
  color: string;
  strokeWidth: number;
  fill: boolean;
  /** Diameter and number of the next step marker. */
  step: { size: number; value: number };
}

export const nextStepValue = (shapes: readonly Shape[]): number =>
  shapes.reduce((max, shape) => (shape.type === 'step' ? Math.max(max, shape.value) : max), 0) + 1;

let counter = 0;

/** Unique without `crypto.randomUUID`, which needs a secure context. */
export function createShapeId(): string {
  counter += 1;
  return `s${Date.now().toString(36)}-${counter}-${Math.random().toString(36).slice(2, 7)}`;
}

export function startShape(tool: DrawTool, at: Point, style: NewShapeStyle): Shape {
  const base = {
    id: createShapeId(),
    stroke: style.color,
    strokeWidth: style.strokeWidth,
    opacity: 1,
  };
  switch (tool) {
    case 'arrow':
    case 'line':
      return { ...base, type: tool, x1: at.x, y1: at.y, x2: at.x, y2: at.y };
    case 'rect':
    case 'ellipse': {
      const fill = style.fill ? fillFor(style.color) : null;
      return { ...base, type: tool, x: at.x, y: at.y, width: 0, height: 0, fill };
    }
    case 'redact':
    case 'pixelate':
      return { ...base, type: tool, x: at.x, y: at.y, width: 0, height: 0 };
    case 'step':
      return { ...base, type: tool, x: at.x, y: at.y, ...style.step };
    case 'pen':
    case 'highlighter':
      return { ...base, type: tool, points: [[at.x, at.y]] };
  }
}

/** The end point snapped to the nearest multiple of 45 degrees from `from`. */
export function snapAngle(from: Point, to: Point): Point {
  const step = Math.PI / 4;
  const angle = Math.round(Math.atan2(to.y - from.y, to.x - from.x) / step) * step;
  const length = Math.hypot(to.x - from.x, to.y - from.y);
  return { x: from.x + Math.cos(angle) * length, y: from.y + Math.sin(angle) * length };
}

/**
 * @param points Pointer positions since the last update (freehand keeps them all).
 * @param constrain Shift: 45 degree lines, squares and circles.
 */
export function updateShape(
  shape: Shape,
  start: Point,
  points: readonly Point[],
  constrain: boolean,
): Shape {
  const last = points[points.length - 1];
  if (!last) return shape;
  switch (shape.type) {
    case 'arrow':
    case 'line': {
      const end = constrain ? snapAngle(start, last) : last;
      return { ...shape, x2: end.x, y2: end.y };
    }
    case 'rect':
    case 'ellipse':
    case 'redact':
    case 'pixelate': {
      let dx = last.x - start.x;
      let dy = last.y - start.y;
      if (constrain) {
        const side = Math.max(Math.abs(dx), Math.abs(dy));
        dx = side * (Math.sign(dx) || 1);
        dy = side * (Math.sign(dy) || 1);
      }
      return {
        ...shape,
        x: Math.min(start.x, start.x + dx),
        y: Math.min(start.y, start.y + dy),
        width: Math.abs(dx),
        height: Math.abs(dy),
      };
    }
    case 'pen':
    case 'highlighter':
      return {
        ...shape,
        points: [...shape.points, ...points.map(({ x, y }): [number, number] => [x, y])],
      };
    case 'step':
      return { ...shape, x: last.x, y: last.y };
    default:
      return shape;
  }
}

/** A click without a drag creates nothing, except a pen dot. */
export function isEmptyShape(shape: Shape, minSize: number): boolean {
  switch (shape.type) {
    case 'arrow':
    case 'line':
      return Math.hypot(shape.x2 - shape.x1, shape.y2 - shape.y1) < minSize;
    case 'rect':
    case 'ellipse':
      return Math.max(shape.width, shape.height) < minSize;
    case 'redact':
    case 'pixelate':
      return Math.min(shape.width, shape.height) < minSize;
    case 'highlighter': {
      const [first] = shape.points;
      return shape.points.every(
        ([x, y]) => Math.hypot(x - (first?.[0] ?? x), y - (first?.[1] ?? y)) < minSize,
      );
    }
    default:
      return false;
  }
}
