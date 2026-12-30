/** Geometry of the crop frame, in whole image pixels (IM-10). */
import { boxFromPoints, isInBox } from '../../core/geometry';
import { getHandles, type HandleId } from '../../core/resize';
import type { Box, Point, Size } from '../../core/types';

const MIN_SIDE = 8;

export type CropDrag =
  | { kind: 'move'; start: Point; frame: Box }
  | { kind: 'resize'; handle: HandleId; frame: Box }
  | { kind: 'new'; start: Point; frame: Box };

export const cropHandles = (frame: Box) =>
  getHandles({ ...frame, id: '', type: 'redact', stroke: '', strokeWidth: 0, opacity: 1 }, () => 0);

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

export function moveFrame(frame: Box, dx: number, dy: number, image: Size): Box {
  return {
    ...frame,
    x: Math.round(clamp(frame.x + dx, 0, image.width - frame.width)),
    y: Math.round(clamp(frame.y + dy, 0, image.height - frame.height)),
  };
}

/** @param reach Handle radius in image pixels. */
export function startCropDrag(at: Point, frame: Box, reach: number, image: Size): CropDrag {
  const handle = cropHandles(frame)
    .map((item) => ({ id: item.id, distance: Math.hypot(item.x - at.x, item.y - at.y) }))
    .filter((item) => item.distance <= reach)
    .sort((a, b) => a.distance - b.distance)[0];
  if (handle) return { kind: 'resize', handle: handle.id, frame };
  // With the whole image framed there is nowhere to move it, so a drag draws a new frame.
  const full = frame.width >= image.width && frame.height >= image.height;
  return { kind: !full && isInBox(at, frame) ? 'move' : 'new', start: at, frame };
}

export function updateCropDrag(drag: CropDrag, to: Point, image: Size): Box {
  if (drag.kind === 'move') {
    return moveFrame(drag.frame, to.x - drag.start.x, to.y - drag.start.y, image);
  }
  const end = {
    x: Math.round(clamp(to.x, 0, image.width)),
    y: Math.round(clamp(to.y, 0, image.height)),
  };
  let box: Box;
  if (drag.kind === 'new') {
    const start = {
      x: Math.round(clamp(drag.start.x, 0, image.width)),
      y: Math.round(clamp(drag.start.y, 0, image.height)),
    };
    box = boxFromPoints([start, end]);
  } else {
    const { x, y, width, height } = drag.frame;
    const { handle } = drag;
    box = boxFromPoints([
      { x: handle.includes('w') ? end.x : x, y: handle.includes('n') ? end.y : y },
      {
        x: handle.includes('e') ? end.x : x + width,
        y: handle.includes('s') ? end.y : y + height,
      },
    ]);
  }
  return box.width >= MIN_SIDE && box.height >= MIN_SIDE ? box : drag.frame;
}
