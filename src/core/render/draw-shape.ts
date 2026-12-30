/**
 * The only shape renderer (IM-04): the screen and the export both call it, so what is seen is
 * what gets saved. The context transform must already map image pixels to the target.
 */
import { arrowHead, normalizeBox } from '../geometry';
import { FONT_FAMILY, layoutText } from '../text';
import type { BoxShape, LineShape, PathShape, Shape, StepShape, TextShape } from '../types';
import { drawPixelate, drawRedact } from './draw-censor';
import { createContextMeasure, type DrawEnv } from './env';
import { contrastColor } from './color';

const HIGHLIGHTER_ALPHA = 0.4;

function drawLine(ctx: CanvasRenderingContext2D, shape: LineShape): void {
  const head = shape.type === 'arrow' ? arrowHead(shape) : null;
  const end = head?.base ?? { x: shape.x2, y: shape.y2 };
  ctx.beginPath();
  ctx.moveTo(shape.x1, shape.y1);
  ctx.lineTo(end.x, end.y);
  ctx.stroke();
  if (!head) return;
  ctx.fillStyle = shape.stroke;
  ctx.beginPath();
  ctx.moveTo(head.tip.x, head.tip.y);
  ctx.lineTo(head.left.x, head.left.y);
  ctx.lineTo(head.right.x, head.right.y);
  ctx.closePath();
  ctx.fill();
}

function drawBox(ctx: CanvasRenderingContext2D, shape: BoxShape): void {
  const { x, y, width, height } = normalizeBox(shape);
  ctx.beginPath();
  if (shape.type === 'rect') ctx.rect(x, y, width, height);
  else ctx.ellipse(x + width / 2, y + height / 2, width / 2, height / 2, 0, 0, Math.PI * 2);
  if (shape.fill !== null) {
    ctx.fillStyle = shape.fill;
    ctx.fill();
  }
  ctx.stroke();
}

/** One path per stroke, so a translucent line does not darken where it crosses itself. */
function drawPath(ctx: CanvasRenderingContext2D, shape: PathShape): void {
  const [first, ...rest] = shape.points;
  if (!first) return;
  ctx.beginPath();
  if (rest.length === 0) {
    ctx.fillStyle = shape.stroke;
    ctx.arc(first[0], first[1], shape.strokeWidth / 2, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  ctx.moveTo(...first);
  for (const point of rest) ctx.lineTo(...point);
  ctx.stroke();
}

/**
 * Distance from the middle of a line to its baseline, computed the way CSS does, so that the
 * painted text sits exactly where it was typed.
 */
function baselineOffset(ctx: CanvasRenderingContext2D, fontSize: number): number {
  const { fontBoundingBoxAscent: up, fontBoundingBoxDescent: down } = ctx.measureText('M');
  // Engines without font metrics get the typical proportion of a sans serif.
  return (up - down) / 2 || fontSize * 0.35;
}

function drawText(ctx: CanvasRenderingContext2D, shape: TextShape): void {
  const layout = layoutText(shape, createContextMeasure(ctx));
  const { font, lines, lineHeight, padding } = layout;
  ctx.translate(shape.x, shape.y);
  ctx.rotate(((shape.angle ?? 0) * Math.PI) / 180);
  if (shape.background !== null) {
    ctx.fillStyle = shape.background;
    ctx.fillRect(0, 0, layout.width, layout.height);
  }
  ctx.font = font;
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';
  ctx.fillStyle = shape.stroke;
  const baseline = baselineOffset(ctx, shape.fontSize);
  lines.forEach((line, index) => {
    ctx.fillText(line, padding, padding + lineHeight * (index + 0.5) + baseline);
  });
}

function drawStep(ctx: CanvasRenderingContext2D, shape: StepShape, env: DrawEnv): void {
  ctx.fillStyle = shape.stroke;
  ctx.beginPath();
  ctx.arc(shape.x, shape.y, shape.size / 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.translate(shape.x, shape.y);
  // The number stays upright on a rotated image.
  ctx.rotate((-env.rotation * Math.PI) / 180);
  ctx.font = `bold ${stepFontSize(shape)}px ${FONT_FAMILY}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = contrastColor(shape.stroke);
  ctx.fillText(String(shape.value), 0, 0);
}

const stepFontSize = ({ size, value }: StepShape): number =>
  size * (String(value).length > 2 ? 0.4 : 0.55);

export function drawShape(ctx: CanvasRenderingContext2D, shape: Shape, env: DrawEnv): void {
  ctx.save();
  ctx.globalAlpha = shape.opacity;
  ctx.globalCompositeOperation = 'source-over';
  ctx.strokeStyle = shape.stroke;
  ctx.lineWidth = shape.strokeWidth;
  ctx.lineCap = shape.type === 'arrow' || shape.type === 'highlighter' ? 'butt' : 'round';
  ctx.lineJoin = 'round';
  switch (shape.type) {
    case 'arrow':
    case 'line':
      drawLine(ctx, shape);
      break;
    case 'rect':
    case 'ellipse':
      drawBox(ctx, shape);
      break;
    case 'pen':
      drawPath(ctx, shape);
      break;
    case 'highlighter':
      ctx.globalCompositeOperation = 'multiply';
      ctx.globalAlpha = shape.opacity * HIGHLIGHTER_ALPHA;
      drawPath(ctx, shape);
      break;
    case 'text':
      drawText(ctx, shape);
      break;
    case 'step':
      drawStep(ctx, shape, env);
      break;
    case 'redact':
      ctx.globalAlpha = 1;
      drawRedact(ctx, shape);
      break;
    case 'pixelate':
      ctx.globalAlpha = 1;
      drawPixelate(ctx, shape, env);
      break;
  }
  ctx.restore();
}
