/** Redaction and pixelation (IM-04). Both ignore `opacity`: hidden data must not show through. */
import { boxFromPoints, normalizeBox } from '../geometry';
import type { Box, CensorShape, Point } from '../types';
import type { DrawEnv } from './env';

const MIN_BLOCK = 16;
const MAX_BLOCKS = 20;

/**
 * Fills the box rounded outwards to whole device pixels: an anti-aliased edge would leave a
 * faint copy of the pixels underneath, typically after downscaling with `maxWidth`.
 */
function fillSolid(ctx: CanvasRenderingContext2D, box: Box, color: string): void {
  const { a, b, c, d, e, f } = ctx.getTransform();
  const toDevice = (x: number, y: number): Point => ({
    x: a * x + c * y + e,
    y: b * x + d * y + f,
  });
  const device = boxFromPoints([
    toDevice(box.x, box.y),
    toDevice(box.x + box.width, box.y + box.height),
  ]);
  const left = Math.floor(device.x);
  const top = Math.floor(device.y);
  const width = Math.ceil(device.x + device.width) - left;
  const height = Math.ceil(device.y + device.height) - top;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  // Black goes first so that a translucent or invalid color can never leave the data visible.
  for (const fill of ['#000000', color]) {
    ctx.fillStyle = fill;
    ctx.fillRect(left, top, width, height);
  }
}

export function drawRedact(ctx: CanvasRenderingContext2D, shape: CensorShape): void {
  const box = normalizeBox(shape);
  if (box.width === 0 || box.height === 0) return;
  fillSolid(ctx, box, shape.stroke);
}

/** Averages the original image by halving it repeatedly, then scales it back up unsmoothed. */
function downscale(env: DrawEnv, source: Box, columns: number, rows: number): HTMLCanvasElement {
  let current: CanvasImageSource = env.image;
  let from = source;
  for (;;) {
    const width = Math.max(columns, Math.ceil(from.width / 2));
    const height = Math.max(rows, Math.ceil(from.height / 2));
    const canvas = env.createCanvas(width, height);
    canvas
      .getContext('2d')
      ?.drawImage(current, from.x, from.y, from.width, from.height, 0, 0, width, height);
    if (width === columns && height === rows) return canvas;
    current = canvas;
    from = { x: 0, y: 0, width, height };
  }
}

export function drawPixelate(
  ctx: CanvasRenderingContext2D,
  shape: CensorShape,
  env: DrawEnv,
): void {
  const box = normalizeBox(shape);
  const x = Math.max(0, Math.floor(box.x));
  const y = Math.max(0, Math.floor(box.y));
  const width = Math.min(env.width, Math.ceil(box.x + box.width)) - x;
  const height = Math.min(env.height, Math.ceil(box.y + box.height)) - y;
  if (width <= 0 || height <= 0) return;

  const block = Math.max(MIN_BLOCK, Math.ceil(Math.max(width, height) / MAX_BLOCKS));
  const columns = Math.ceil(width / block);
  const rows = Math.ceil(height / block);
  const small = downscale(env, { x, y, width, height }, columns, rows);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(small, 0, 0, columns, rows, x, y, width, height);
}
