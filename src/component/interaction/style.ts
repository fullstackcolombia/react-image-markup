/** Toolbar style settings and how they map to shape properties (IM-06, IM-08, IM-09). */
import { contrastColor } from '../../core/render/color';
import type { Shape, Size, ToolId } from '../../core/types';

export type DrawTool = Exclude<ToolId, 'select' | 'text' | 'crop'>;

export const EDITOR_TOOLS: readonly ToolId[] = [
  'select',
  'arrow',
  'line',
  'rect',
  'ellipse',
  'pen',
  'highlighter',
  'text',
  'step',
  'redact',
  'pixelate',
  'crop',
];

export const DEFAULT_COLORS = [
  '#e5484d',
  '#f76b15',
  '#ffc53d',
  '#30a46c',
  '#0090ff',
  '#8e4ec6',
  '#111111',
  '#ffffff',
];

/** Some tools keep their own color: a yellow highlighter and a black redaction by default. */
export const OWN_COLORS = { highlighter: '#ffc53d', redact: '#111111' } as const;

export type WidthLevel = 'thin' | 'medium' | 'thick';

export interface StyleSettings {
  color: string;
  width: WidthLevel;
  fill: boolean;
}

/** Which style controls change something for a tool or shape type. */
export function controlsFor(kind: ToolId) {
  const censor = kind === 'redact' || kind === 'pixelate';
  return {
    color: kind !== 'pixelate' && kind !== 'crop',
    width: !censor && kind !== 'crop',
    fill: kind === 'select' || kind === 'rect' || kind === 'ellipse' || kind === 'text',
  };
}

const FACTORS: Record<WidthLevel, number> = { thin: 1, medium: 2, thick: 3.5 };
export const WIDTH_LEVELS = Object.keys(FACTORS) as WidthLevel[];

const HIGHLIGHTER_FACTOR = 5;
const FONT_FACTORS: Record<WidthLevel, number> = { thin: 1, medium: 1.5, thick: 2.25 };

const longSide = (image: Size) => Math.max(image.width, image.height);

/** Stroke width in image pixels, proportional to the image so 400px and 4000px look alike. */
export function strokeWidthFor(level: WidthLevel, type: Shape['type'], image: Size): number {
  const base = Math.max(1.5, longSide(image) / 400);
  return base * FACTORS[level] * (type === 'highlighter' ? HIGHLIGHTER_FACTOR : 1);
}

export const fontSizeFor = (level: WidthLevel, image: Size): number =>
  Math.max(16, longSide(image) / 50) * FONT_FACTORS[level];

export const stepSizeFor = (level: WidthLevel, image: Size): number =>
  Math.max(22, longSide(image) / 32) * FONT_FACTORS[level];

export function widthLevelOf(shape: Shape, image: Size): WidthLevel | null {
  const matches = (level: WidthLevel) => {
    const [actual, expected] =
      shape.type === 'text'
        ? [shape.fontSize, fontSizeFor(level, image)]
        : shape.type === 'step'
          ? [shape.size, stepSizeFor(level, image)]
          : [shape.strokeWidth, strokeWidthFor(level, shape.type, image)];
    return Math.abs(actual - expected) < 0.01;
  };
  return WIDTH_LEVELS.find(matches) ?? null;
}

export function isFilled(shape: Shape): boolean | null {
  if (shape.type === 'rect' || shape.type === 'ellipse') return shape.fill !== null;
  return shape.type === 'text' ? shape.background !== null : null;
}

/** Translucent version of a color, used to fill boxes. */
export function fillFor(color: string): string {
  return /^#[\da-f]{6}$/i.test(color)
    ? `${color}40`
    : `color-mix(in srgb, ${color} 25%, transparent)`;
}

export function restyle(shape: Shape, patch: Partial<StyleSettings>, image: Size): Shape {
  const stroke = patch.color ?? shape.stroke;
  const { width } = patch;
  const filled = patch.fill ?? isFilled(shape);
  switch (shape.type) {
    case 'text':
      return {
        ...shape,
        stroke,
        fontSize: width ? fontSizeFor(width, image) : shape.fontSize,
        background: filled ? contrastColor(stroke) : null,
      };
    case 'step':
      return { ...shape, stroke, size: width ? stepSizeFor(width, image) : shape.size };
    default: {
      const strokeWidth = width ? strokeWidthFor(width, shape.type, image) : shape.strokeWidth;
      if (shape.type !== 'rect' && shape.type !== 'ellipse') {
        return { ...shape, stroke, strokeWidth };
      }
      return { ...shape, stroke, strokeWidth, fill: filled ? fillFor(stroke) : null };
    }
  }
}
