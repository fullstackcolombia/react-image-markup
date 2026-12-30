import { describe, expect, it } from 'vitest';
import { createDocument } from '../src/core/document';
import { bringToFront, duplicateShape } from '../src/component/interaction/document-ops';
import {
  isEmptyShape,
  snapAngle,
  startShape,
  updateShape,
} from '../src/component/interaction/draw';
import { startGesture, updateGesture } from '../src/component/interaction/gesture';
import { handleAt } from '../src/component/interaction/select';
import { restyle, strokeWidthFor, widthLevelOf } from '../src/component/interaction/style';
import { clampPlacement, fitPlacement, zoomAt } from '../src/component/interaction/zoom';
import { measure, shapes } from './fixtures';

const style = { color: '#ff0000', strokeWidth: 4, fill: false, step: { size: 30, value: 1 } };
const start = { x: 10, y: 10 };

describe('drawing', () => {
  it('constrains to squares and 45 degree lines', () => {
    const rect = updateShape(startShape('rect', start, style), start, [{ x: -20, y: 20 }], true);
    expect(rect).toMatchObject({ x: -20, y: 10, width: 30, height: 30 });
    const end = snapAngle({ x: 0, y: 0 }, { x: 10, y: 9 });
    expect(end.x).toBeCloseTo(end.y);
  });

  it('keeps every freehand point', () => {
    const pen = updateShape(startShape('pen', start, style), start, [start, start], false);
    expect(pen).toMatchObject({
      points: [
        [10, 10],
        [10, 10],
        [10, 10],
      ],
    });
  });

  it.each(['arrow', 'line', 'rect', 'ellipse', 'highlighter'] as const)(
    'discards a %s made by a click',
    (tool) => {
      expect(isEmptyShape(startShape(tool, start, style), 3)).toBe(true);
    },
  );

  it('keeps a pen dot', () => {
    expect(isEmptyShape(startShape('pen', start, style), 3)).toBe(false);
  });
});

describe('style', () => {
  it('scales strokes with the image and thickens the highlighter', () => {
    const small = { width: 400, height: 300 };
    const big = { width: 4000, height: 3000 };
    expect(strokeWidthFor('medium', 'arrow', small)).toBe(3);
    expect(strokeWidthFor('medium', 'arrow', big)).toBe(20);
    expect(strokeWidthFor('medium', 'highlighter', big)).toBe(100);
    expect(widthLevelOf({ ...shapes.arrow, strokeWidth: 35 }, big)).toBe('thick');
  });

  it('keeps the fill in step with the color', () => {
    const size = { width: 400, height: 300 };
    const filled = restyle(shapes.rect, { fill: true }, size);
    expect(filled).toMatchObject({ fill: '#ff000040' });
    expect(restyle(filled, { color: '#00ff00' }, size)).toMatchObject({ fill: '#00ff0040' });
  });
});

describe('selection', () => {
  const context = {
    doc: { ...createDocument(), shapes: [shapes.rect] },
    tool: 'select' as const,
    style: {
      color: '#ff0000',
      width: 'medium' as const,
      fill: false,
      step: { size: 30, value: 1 },
    },
    selected: null,
    zoom: 1,
    imageSize: { width: 400, height: 300 },
    measure,
  };

  it('moves the shape under the pointer', () => {
    const gesture = startGesture({ x: 10, y: 50 }, context)!;
    const moved = updateGesture(gesture, [{ x: 15, y: 55 }], false, measure);
    expect(moved).toMatchObject({ kind: 'move', shape: { x: 15, y: 25 } });
  });

  it('resizes from a handle of the selection, even with a drawing tool', () => {
    const gesture = startGesture(
      { x: 118, y: 88 },
      { ...context, tool: 'rect', selected: shapes.rect },
    )!;
    expect(gesture).toMatchObject({ kind: 'resize', handle: 'se' });
  });

  it('prefers moving a tiny shape over its overlapping handles', () => {
    const tiny = { ...shapes.rect, x: 0, y: 0, width: 20, height: 20 };
    expect(handleAt(tiny, { x: 10, y: 10 }, 1, measure)).toBeNull();
    expect(handleAt(tiny, { x: 21, y: 21 }, 1, measure)).toBe('se');
  });

  it('duplicates and reorders', () => {
    const doc = { ...createDocument(), shapes: [shapes.rect] };
    const copy = duplicateShape(doc, shapes.rect, 8);
    expect(copy.doc.shapes).toHaveLength(2);
    expect(copy.id).not.toBe(shapes.rect.id);
    expect(bringToFront(copy.doc, shapes.rect.id).shapes[1]?.id).toBe(shapes.rect.id);
  });
});

describe('zoom', () => {
  const stage = { width: 432, height: 332 };
  const view = { width: 800, height: 600 };

  it('fits and centers without enlarging', () => {
    expect(fitPlacement(stage, view)).toEqual({ zoom: 0.5, x: 16, y: 16 });
    expect(fitPlacement(stage, { width: 100, height: 100 }).zoom).toBe(1);
  });

  it('keeps the point under the cursor', () => {
    const next = zoomAt(fitPlacement(stage, view), { x: 216, y: 166 }, 4, stage, view);
    expect((216 - next.x) / next.zoom).toBeCloseTo(400);
    expect((166 - next.y) / next.zoom).toBeCloseTo(300);
  });

  it('does not let the image leave the stage', () => {
    expect(clampPlacement({ zoom: 1, x: 900, y: -900 }, stage, view)).toMatchObject({
      x: 16,
      y: -284,
    });
  });
});
