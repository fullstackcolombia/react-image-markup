import type { MeasureText } from '../src/core/text';

/** Deterministic measure: every character is half the font size wide. */
const fontSize = (font: string) => parseFloat(/([\d.]+)px/.exec(font)?.[1] ?? '');

export const measure: MeasureText = (line, font) => (line.length * fontSize(font)) / 2;

const base = { id: 's', stroke: '#ff0000', strokeWidth: 4, opacity: 1 };

export const shapes = {
  arrow: { ...base, type: 'arrow', x1: 0, y1: 0, x2: 100, y2: 0 },
  line: { ...base, type: 'line', x1: 0, y1: 0, x2: 100, y2: 100 },
  rect: { ...base, type: 'rect', x: 10, y: 20, width: 100, height: 60, fill: null },
  ellipse: { ...base, type: 'ellipse', x: 0, y: 0, width: 100, height: 60, fill: null },
  pen: {
    ...base,
    type: 'pen',
    points: [
      [0, 0],
      [50, 20],
      [100, 40],
    ] as [number, number][],
  },
  highlighter: {
    ...base,
    type: 'highlighter',
    points: [
      [0, 0],
      [100, 0],
    ] as [number, number][],
  },
  text: { ...base, type: 'text', x: 0, y: 0, text: 'abcd\nab', fontSize: 20, background: null },
  step: { ...base, type: 'step', x: 50, y: 50, value: 1, size: 40 },
  redact: { ...base, type: 'redact', x: 10, y: 10, width: 40, height: 20, opacity: 0.1 },
  pixelate: { ...base, type: 'pixelate', x: 10, y: 10, width: 64, height: 32 },
} as const;
