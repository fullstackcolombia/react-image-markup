import { describe, expect, it } from 'vitest';
import type { Matrix } from '../src/core/view';
import {
  getOutputSize,
  getViewTransform,
  imageToView,
  resolveCrop,
  viewMatrix,
  viewToImage,
} from '../src/core/view';
import type { Rotation } from '../src/core/types';

const image = { width: 800, height: 600 };
const crop = { x: 100, y: 50, width: 400, height: 200 };

describe.each<[Rotation, number, number, number, number]>([
  [0, 400, 200, 10, 20],
  [90, 200, 400, 180, 10],
  [180, 400, 200, 390, 180],
  [270, 200, 400, 20, 390],
])('rotation %i', (rotation, width, height, viewX, viewY) => {
  const transform = getViewTransform({ crop, rotation }, image);
  const point = { x: 110, y: 70 };

  it('swaps the view size when sideways', () => {
    expect(transform).toMatchObject({ width, height });
  });

  it('round-trips exactly', () => {
    const view = imageToView(point, transform);
    expect(view).toEqual({ x: viewX, y: viewY });
    expect(viewToImage(view, transform)).toEqual(point);
    expect(viewToImage(imageToView(point, transform, 0.5), transform, 0.5)).toEqual(point);
  });

  it('matches the canvas matrix', () => {
    const [a, b, c, d, e, f]: Matrix = viewMatrix(transform, 2);
    expect({ x: a * point.x + c * point.y + e, y: b * point.x + d * point.y + f }).toEqual(
      imageToView(point, transform, 2),
    );
  });
});

describe('crop and output size', () => {
  it('clamps an inverted or overflowing crop', () => {
    expect(resolveCrop({ x: 900, y: 100, width: -200, height: 900 }, image)).toEqual({
      x: 700,
      y: 100,
      width: 100,
      height: 500,
    });
    expect(resolveCrop({ x: 10, y: 10, width: 0, height: 0 }, image)).toEqual({
      x: 0,
      y: 0,
      ...image,
    });
  });

  it('shrinks to maxWidth and never enlarges', () => {
    const doc = { crop: null, rotation: 90 as const };
    expect(getOutputSize(doc, image, 300)).toEqual({ width: 300, height: 400, scale: 0.5 });
    expect(getOutputSize(doc, image, 5000)).toEqual({ width: 600, height: 800, scale: 1 });
  });
});
