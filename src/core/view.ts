/**
 * Mapping between image pixels (document space) and view pixels: the cropped region, rotated
 * clockwise, with its top-left corner at the origin (IM-02).
 */
import { normalizeBox } from './geometry';
import type { Box, MarkupDocument, Point, Rotation, Size } from './types';

export interface ViewTransform {
  crop: Box;
  rotation: Rotation;
  /** View size at scale 1. */
  width: number;
  height: number;
}

/** Canvas matrix in `[a, b, c, d, e, f]` order. */
export type Matrix = [number, number, number, number, number, number];

/** The crop snapped to whole pixels inside the image; the whole image when empty or unset. */
export function resolveCrop(crop: Box | null, image: Size): Box {
  const full = { x: 0, y: 0, width: image.width, height: image.height };
  if (!crop) return full;
  const box = normalizeBox(crop);
  const x = Math.max(0, Math.round(box.x));
  const y = Math.max(0, Math.round(box.y));
  const width = Math.min(image.width, Math.round(box.x + box.width)) - x;
  const height = Math.min(image.height, Math.round(box.y + box.height)) - y;
  return width > 0 && height > 0 ? { x, y, width, height } : full;
}

export function getViewTransform(
  doc: Pick<MarkupDocument, 'crop' | 'rotation'>,
  image: Size,
): ViewTransform {
  const crop = resolveCrop(doc.crop, image);
  const sideways = doc.rotation === 90 || doc.rotation === 270;
  return {
    crop,
    rotation: doc.rotation,
    width: sideways ? crop.height : crop.width,
    height: sideways ? crop.width : crop.height,
  };
}

export function imageToView(point: Point, { crop, rotation }: ViewTransform, scale = 1): Point {
  const x = point.x - crop.x;
  const y = point.y - crop.y;
  const rotated = {
    0: { x, y },
    90: { x: crop.height - y, y: x },
    180: { x: crop.width - x, y: crop.height - y },
    270: { x: y, y: crop.width - x },
  }[rotation];
  return { x: rotated.x * scale, y: rotated.y * scale };
}

export function viewToImage(point: Point, { crop, rotation }: ViewTransform, scale = 1): Point {
  const x = point.x / scale;
  const y = point.y / scale;
  const local = {
    0: { x, y },
    90: { x: y, y: crop.height - x },
    180: { x: crop.width - x, y: crop.height - y },
    270: { x: crop.width - y, y: x },
  }[rotation];
  return { x: local.x + crop.x, y: local.y + crop.y };
}

/** The canvas equivalent of `imageToView`, optionally shifted by `offset` target pixels. */
export function viewMatrix(
  transform: ViewTransform,
  scale = 1,
  offset: Point = { x: 0, y: 0 },
): Matrix {
  const origin = imageToView({ x: 0, y: 0 }, transform, scale);
  const [a, b, c, d] = (
    {
      0: [1, 0, 0, 1],
      90: [0, 1, -1, 0],
      180: [-1, 0, 0, -1],
      270: [0, -1, 1, 0],
    } as const
  )[transform.rotation];
  return [a * scale, b * scale, c * scale, d * scale, origin.x + offset.x, origin.y + offset.y];
}

/** Exported bitmap size. `maxWidth` only ever shrinks. */
export function getOutputSize(
  doc: Pick<MarkupDocument, 'crop' | 'rotation'>,
  image: Size,
  maxWidth?: number,
): Size & { scale: number } {
  const { width, height } = getViewTransform(doc, image);
  const scale = maxWidth && maxWidth > 0 ? Math.min(1, maxWidth / width) : 1;
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
    scale,
  };
}
