/** Placement of the view inside the stage (IM-05). `x`/`y` is its top-left in CSS pixels. */
import type { Point, Size } from '../../core/types';

export interface Placement extends Point {
  zoom: number;
}

const PADDING = 16;
const MAX_ZOOM = 16;

/** Whole image visible and centered; small images are not enlarged. */
export function fitPlacement(stage: Size, view: Size): Placement {
  const zoom = Math.max(
    0.001,
    Math.min(
      1,
      (stage.width - PADDING * 2) / view.width,
      (stage.height - PADDING * 2) / view.height,
    ),
  );
  return {
    zoom,
    x: (stage.width - view.width * zoom) / 2,
    y: (stage.height - view.height * zoom) / 2,
  };
}

/** Centers an axis that fits and keeps a larger one from leaving a gap beyond the padding. */
function clampAxis(position: number, stage: number, content: number): number {
  if (content <= stage - PADDING * 2) return (stage - content) / 2;
  return Math.min(PADDING, Math.max(stage - content - PADDING, position));
}

export function clampPlacement({ zoom, x, y }: Placement, stage: Size, view: Size): Placement {
  return {
    zoom,
    x: clampAxis(x, stage.width, view.width * zoom),
    y: clampAxis(y, stage.height, view.height * zoom),
  };
}

/** Zooms by `factor` keeping the image point under `anchor` still. */
export function zoomAt(
  placement: Placement,
  anchor: Point,
  factor: number,
  stage: Size,
  view: Size,
): Placement {
  const min = Math.min(fitPlacement(stage, view).zoom, 0.1);
  const zoom = Math.min(MAX_ZOOM, Math.max(min, placement.zoom * factor));
  const ratio = zoom / placement.zoom;
  return clampPlacement(
    {
      zoom,
      x: anchor.x - (anchor.x - placement.x) * ratio,
      y: anchor.y - (anchor.y - placement.y) * ratio,
    },
    stage,
    view,
  );
}
