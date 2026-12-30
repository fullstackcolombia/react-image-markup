import type { MeasureText } from '../text';
import type { Rotation, Size } from '../types';

/** What the renderer needs besides the context. Image dimensions are its natural size. */
export interface DrawEnv extends Size {
  image: CanvasImageSource;
  createCanvas: (width: number, height: number) => HTMLCanvasElement;
  rotation: Rotation;
}

export function createContextMeasure(ctx: CanvasRenderingContext2D): MeasureText {
  return (line, font) => {
    ctx.save();
    ctx.font = font;
    const { width } = ctx.measureText(line);
    ctx.restore();
    return width;
  };
}
