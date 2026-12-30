import type { Shape } from './types';

/**
 * Bottom-to-top painting order. Pixelation samples the original image, so it always goes first:
 * painted over a redaction it would otherwise reveal what that redaction hides.
 */
export function paintOrder(shapes: readonly Shape[]): Shape[] {
  return [
    ...shapes.filter((shape) => shape.type === 'pixelate'),
    ...shapes.filter((shape) => shape.type !== 'pixelate'),
  ];
}
