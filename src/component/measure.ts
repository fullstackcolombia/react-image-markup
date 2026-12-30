import { createCanvas } from '../core/canvas';
import { createContextMeasure } from '../core/render/env';
import type { MeasureText } from '../core/text';

let measure: MeasureText | null = null;

/** Text measurement for hit testing, backed by one lazily created canvas. */
export const measureText: MeasureText = (line, font) => {
  if (!measure) {
    const ctx = createCanvas(1, 1).getContext('2d');
    if (!ctx) return 0;
    measure = createContextMeasure(ctx);
  }
  return measure(line, font);
};
