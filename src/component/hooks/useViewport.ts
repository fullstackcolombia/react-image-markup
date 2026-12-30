/** Zoom and pan of the stage, plus screen/image coordinate mapping (IM-05). */
import { useCallback, useMemo, useState } from 'react';
import type { MarkupDocument, Point, Size } from '../../core/types';
import { getViewTransform, imageToView, viewToImage } from '../../core/view';
import { clampPlacement, fitPlacement, type Placement, zoomAt } from '../interaction/zoom';
import { useElementSize } from './useElement';

/**
 * @param doc Crop and rotation to show.
 * @param locked Keeps the whole view fitted, ignoring any manual zoom (crop mode).
 */
export function useViewport(
  image: HTMLImageElement | null,
  imageSize: Size,
  doc: Pick<MarkupDocument, 'crop' | 'rotation'>,
  locked: boolean,
) {
  const { setElement, element, size: stage } = useElementSize();
  const transform = useMemo(
    () => getViewTransform({ crop: doc.crop, rotation: doc.rotation }, imageSize),
    [doc.crop, doc.rotation, imageSize],
  );
  /** A manual zoom only applies to the view it was made on; anything else goes back to fit. */
  const key = `${transform.width}x${transform.height}:${doc.rotation}:${image?.src ?? ''}`;
  const [manual, setManual] = useState<{ key: string; placement: Placement } | null>(null);
  const isFit = locked || manual?.key !== key;
  const placement =
    isFit || !manual
      ? fitPlacement(stage, transform)
      : clampPlacement(manual.placement, stage, transform);

  const setPlacement = useCallback(
    (next: Placement) => setManual({ key, placement: clampPlacement(next, stage, transform) }),
    [key, stage, transform],
  );

  return {
    setElement,
    element,
    stage,
    imageSize,
    transform,
    placement,
    isFit,
    setPlacement,
    fit: () => setManual(null),
    /** `factor` > 1 zooms in, around `anchor` or the center of the stage. */
    zoom: (factor: number, anchor: Point = { x: stage.width / 2, y: stage.height / 2 }) =>
      setPlacement(zoomAt(placement, anchor, factor, stage, transform)),
    toImage: ({ x, y }: Point, from: Placement = placement) =>
      viewToImage({ x: x - from.x, y: y - from.y }, transform, from.zoom),
    toStage: (point: Point): Point => {
      const view = imageToView(point, transform, placement.zoom);
      return { x: view.x + placement.x, y: view.y + placement.y };
    },
  };
}

export type Viewport = ReturnType<typeof useViewport>;
