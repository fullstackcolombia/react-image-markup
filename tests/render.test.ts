import { describe, expect, it, vi } from 'vitest';
import { createDocument } from '../src/core/document';
import { contrastColor } from '../src/core/render/color';
import { drawDocument } from '../src/core/render/draw-document';
import { drawShape } from '../src/core/render/draw-shape';
import { createContextMeasure, type DrawEnv } from '../src/core/render/env';
import { shapes } from './fixtures';
import { createMockContext } from './mock-canvas';

function createEnv() {
  const scratch = createMockContext();
  const createCanvas = vi.fn(
    (width: number, height: number) =>
      ({ width, height, getContext: () => scratch.ctx }) as unknown as HTMLCanvasElement,
  );
  const image = { tag: 'original' } as unknown as CanvasImageSource;
  const env: DrawEnv = { image, width: 800, height: 600, rotation: 0, createCanvas };
  return { env, createCanvas, scratch };
}

describe('drawShape', () => {
  it('paints every shape type', () => {
    for (const shape of Object.values(shapes)) {
      const { ctx, calls } = createMockContext();
      drawShape(ctx, shape, createEnv().env);
      expect(calls.length, shape.type).toBeGreaterThan(0);
    }
  });

  it('paints redactions fully opaque over a black base, whatever the opacity', () => {
    const { ctx, calls } = createMockContext();
    drawShape(ctx, { ...shapes.redact, stroke: 'transparent', opacity: 0 }, createEnv().env);
    const fills = calls.filter((call) => call.name === 'fillRect');
    expect(fills.map((call) => call.fillStyle)).toEqual(['#000000', 'transparent']);
    expect(fills.every((call) => call.alpha === 1 && call.composite === 'source-over')).toBe(true);
  });

  it('rounds redactions outwards to whole device pixels', () => {
    const { ctx, calls } = createMockContext({ a: 0.33, b: 0, c: 0, d: 0.33, e: 0, f: 0 });
    drawShape(ctx, shapes.redact, createEnv().env);
    expect(calls.find((call) => call.name === 'fillRect')?.args).toEqual([3, 3, 14, 7]);
  });

  it('pixelates from the original image with large blocks', () => {
    const { ctx, calls } = createMockContext();
    const { env, createCanvas, scratch } = createEnv();
    drawShape(ctx, { ...shapes.pixelate, opacity: 0.2 }, env);
    expect(scratch.calls[0]?.args.slice(0, 5)).toEqual([env.image, 10, 10, 64, 32]);
    expect(createCanvas).toHaveBeenLastCalledWith(4, 2);
    const draw = calls.find((call) => call.name === 'drawImage');
    expect(draw?.args.slice(1)).toEqual([0, 0, 4, 2, 10, 10, 64, 32]);
    expect(draw?.alpha).toBe(1);
  });

  it('highlights translucently in multiply mode', () => {
    const { ctx, calls } = createMockContext();
    drawShape(ctx, shapes.highlighter, createEnv().env);
    const stroke = calls.find((call) => call.name === 'stroke');
    expect(stroke).toMatchObject({ composite: 'multiply', alpha: 0.4 });
  });

  it('draws multiline text with an optional background', () => {
    const { ctx, calls } = createMockContext();
    drawShape(ctx, { ...shapes.text, background: '#000000' }, createEnv().env);
    expect(calls.filter((call) => call.name === 'fillText')).toHaveLength(2);
    expect(calls.filter((call) => call.name === 'fillRect')).toHaveLength(1);
    expect(createContextMeasure(ctx)('ab', '10px sans-serif')).toBe(20);
  });

  it('turns rotated text around its anchor', () => {
    const { ctx, calls } = createMockContext();
    drawShape(ctx, { ...shapes.text, angle: 270 }, createEnv().env);
    expect(calls.find((call) => call.name === 'rotate')?.args).toEqual([(270 * Math.PI) / 180]);
    expect(calls.find((call) => call.name === 'fillText')?.args).toEqual(['abcd', 5, 24.5]);
  });

  it('picks a readable step number color', () => {
    expect(contrastColor('#ffff00')).toBe('#000000');
    expect(contrastColor('#009')).toBe('#ffffff');
    expect(contrastColor('rebeccapurple')).toBe('#ffffff');
  });
});

describe('drawDocument', () => {
  it('applies crop and rotation, then paints image, pixelation and shapes in order', () => {
    const { ctx, calls, names } = createMockContext();
    const doc = {
      ...createDocument(),
      rotation: 90 as const,
      crop: { x: 100, y: 50, width: 400, height: 200 },
      shapes: [shapes.redact, shapes.pixelate],
    };
    drawDocument(ctx, doc, createEnv().env, 0.5);
    expect(calls[0]).toMatchObject({ name: 'setTransform', args: [0, 0.5, -0.5, 0, 125, -50] });
    const painted = names().filter((name) => name === 'drawImage' || name === 'fillRect');
    expect(painted).toEqual(['drawImage', 'drawImage', 'fillRect', 'fillRect']);
    expect(calls[1]?.args).toEqual([expect.anything(), 0, 0, 800, 600]);
  });
});
