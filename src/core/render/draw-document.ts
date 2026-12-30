import { paintOrder } from '../paint-order';
import type { MarkupDocument, Point } from '../types';
import { getViewTransform, viewMatrix } from '../view';
import { drawShape } from './draw-shape';
import type { DrawEnv } from './env';

/**
 * Paints the image and its shapes, cropped and rotated, onto a canvas sized
 * `view size * scale`. `offset` places the view elsewhere on a larger canvas (screen preview).
 */
export function drawDocument(
  ctx: CanvasRenderingContext2D,
  doc: MarkupDocument,
  env: Omit<DrawEnv, 'rotation'>,
  scale = 1,
  offset?: Point,
): void {
  const transform = getViewTransform(doc, env);
  const shapeEnv = { ...env, rotation: doc.rotation };
  ctx.save();
  ctx.setTransform(...viewMatrix(transform, scale, offset));
  ctx.drawImage(env.image, 0, 0, env.width, env.height);
  for (const shape of paintOrder(doc.shapes)) drawShape(ctx, shape, shapeEnv);
  ctx.restore();
}
