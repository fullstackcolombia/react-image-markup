import { describe, expect, it } from 'vitest';
import { shapeBounds } from '../src/core/bounds';
import { normalizeBox } from '../src/core/geometry';
import { findShapeAt, hitTest } from '../src/core/hit-test';
import { moveShape } from '../src/core/move';
import { getHandles, resizeShape } from '../src/core/resize';
import type { Shape } from '../src/core/types';
import { measure, shapes } from './fixtures';

/** Per shape: bounds, a point that hits and one that misses. */
const cases: [Shape, number[], [number, number], [number, number]][] = [
  [shapes.arrow, [0, 0, 100, 0], [50, 3], [50, 20]],
  [shapes.line, [0, 0, 100, 100], [50, 52], [80, 20]],
  [shapes.rect, [10, 20, 100, 60], [10, 50], [60, 50]],
  [shapes.ellipse, [0, 0, 100, 60], [50, 0], [50, 30]],
  [shapes.pen, [0, 0, 100, 40], [75, 31], [75, 0]],
  [shapes.highlighter, [0, 0, 100, 0], [30, 2], [30, 15]],
  [shapes.text, [0, 0, 50, 60], [20, 30], [80, 30]],
  [shapes.step, [30, 30, 40, 40], [50, 68], [32, 32]],
  [shapes.redact, [10, 10, 40, 20], [30, 20], [70, 20]],
  [shapes.pixelate, [10, 10, 64, 32], [30, 20], [90, 20]],
];

describe.each(cases)('$type', (shape, [x, y, width, height], inside, outside) => {
  it('has bounds', () => {
    expect(shapeBounds(shape, measure)).toEqual({ x, y, width, height });
  });

  it('is hit only where it is painted', () => {
    expect(hitTest(shape, { x: inside[0], y: inside[1] }, 2, measure)).toBe(true);
    expect(hitTest(shape, { x: outside[0], y: outside[1] }, 2, measure)).toBe(false);
  });

  it('moves without mutating', () => {
    const before = structuredClone(shape);
    const moved = shapeBounds(moveShape(shape, 5, -3), measure);
    expect(moved).toEqual({ x: x! + 5, y: y! - 3, width, height });
    expect(shape).toEqual(before);
  });

  it('resizes from its last handle', () => {
    const handle = getHandles(shape, measure).find(({ id }) => id === 'se' || id === 'end')!;
    const next = resizeShape(shape, handle.id, { x: handle.x + 30, y: handle.y + 30 }, measure);
    expect(shapeBounds(next, measure)).not.toEqual(shapeBounds(shape, measure));
  });
});

describe('inverted boxes', () => {
  it('normalizes a box dragged up and to the left', () => {
    expect(normalizeBox({ x: 50, y: 40, width: -30, height: -20 })).toEqual({
      x: 20,
      y: 20,
      width: 30,
      height: 20,
    });
    const inverted = { ...shapes.rect, x: 110, y: 80, width: -100, height: -60 };
    expect(hitTest(inverted, { x: 10, y: 50 }, 2, measure)).toBe(true);
  });

  it('keeps a positive size when a handle crosses the opposite side', () => {
    const next = resizeShape(shapes.rect, 'se', { x: 0, y: 0 }, measure);
    expect(next).toMatchObject({ x: 0, y: 0, width: 10, height: 20 });
  });
});

describe('resize', () => {
  it('scales pen points with the box and mirrors them when inverted', () => {
    expect(resizeShape(shapes.pen, 'se', { x: 200, y: 80 }, measure)).toMatchObject({
      points: [
        [0, 0],
        [100, 40],
        [200, 80],
      ],
    });
    expect(resizeShape(shapes.pen, 'e', { x: -100, y: 0 }, measure)).toMatchObject({
      points: [
        [0, 0],
        [-50, 20],
        [-100, 40],
      ],
    });
  });

  it('scales highlighter points, tolerating a flat box', () => {
    expect(resizeShape(shapes.highlighter, 'e', { x: 50, y: 0 }, measure)).toMatchObject({
      points: [
        [0, 0],
        [50, 0],
      ],
    });
  });

  it('scales the font keeping the opposite corner', () => {
    const next = resizeShape(shapes.text, 'nw', { x: -50, y: -60 }, measure);
    expect(next).toMatchObject({ fontSize: 40, x: -50, y: -60 });
  });

  it('keeps a step centered', () => {
    expect(resizeShape(shapes.step, 'se', { x: 100, y: 90 }, measure)).toMatchObject({
      x: 50,
      y: 50,
      size: 100,
    });
  });
});

describe('findShapeAt', () => {
  it('returns the topmost shape, with pixelation below the rest', () => {
    const redact = { ...shapes.redact, id: 'redact' };
    const pixelate = { ...shapes.pixelate, id: 'pixelate' };
    expect(findShapeAt([redact, pixelate], { x: 20, y: 20 }, 0, measure)?.id).toBe('redact');
    expect(findShapeAt([redact], { x: 500, y: 500 }, 0, measure)).toBeNull();
  });
});

describe.each<[90 | 180 | 270, number[]]>([
  [90, [40, 100, 60, 50]],
  [180, [50, 40, 50, 60]],
  [270, [100, 50, 60, 50]],
])('text turned %i degrees', (angle, [x, y, width, height]) => {
  const text = { ...shapes.text, x: 100, y: 100, angle };
  const box = { x: x!, y: y!, width: width!, height: height! };
  const center = { x: box.x + box.width / 2, y: box.y + box.height / 2 };

  it('turns its bounds around the anchor', () => {
    expect(shapeBounds(text, measure)).toEqual(box);
  });

  it('is hit inside the turned box', () => {
    expect(hitTest(text, center, 0, measure)).toBe(true);
    expect(hitTest(text, { x: box.x - 5, y: center.y }, 0, measure)).toBe(false);
  });

  it('resizes keeping the opposite image corner', () => {
    const to = { x: box.x + box.width * 2, y: box.y + box.height * 2 };
    const next = resizeShape(text, 'se', to, measure);
    expect(next).toMatchObject({ fontSize: 40, angle });
    const bounds = shapeBounds(next, measure);
    expect({ x: bounds.x, y: bounds.y }).toEqual({ x: box.x, y: box.y });
  });
});
