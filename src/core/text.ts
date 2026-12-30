import type { Box, Rotation, TextShape } from './types';

/** Width in pixels of a single line of text set in the given CSS font. */
export type MeasureText = (line: string, font: string) => number;

export const FONT_FAMILY = 'system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif';

/** Semi-bold, so that annotations stay readable over busy screenshots. */
export const TEXT_WEIGHT = 600;

export const textFont = (fontSize: number): string => `${TEXT_WEIGHT} ${fontSize}px ${FONT_FAMILY}`;

/** Image-space box covered by a `width` x `height` block turned around its top-left corner. */
function turnedBox(x: number, y: number, width: number, height: number, angle: Rotation): Box {
  switch (angle) {
    case 0:
      return { x, y, width, height };
    case 90:
      return { x: x - height, y, width: height, height: width };
    case 180:
      return { x: x - width, y: y - height, width, height };
    case 270:
      return { x, y: y - width, width: height, height: width };
  }
}

/**
 * Lays out a multiline text shape. `x`/`y` is the top-left corner in reading orientation; the
 * padding is always reserved so that toggling the background never moves the text.
 * `width`/`height` are in the text's own frame, `box` is in image space.
 */
export function layoutText(shape: TextShape, measure: MeasureText) {
  const font = textFont(shape.fontSize);
  const lines = shape.text.split('\n');
  const lineHeight = shape.fontSize * 1.25;
  const padding = shape.fontSize * 0.25;
  const textWidth = Math.max(0, ...lines.map((line) => measure(line, font)));
  const width = textWidth + padding * 2;
  const height = lines.length * lineHeight + padding * 2;
  const box = turnedBox(shape.x, shape.y, width, height, shape.angle ?? 0);
  return { font, lines, lineHeight, padding, width, height, box };
}
