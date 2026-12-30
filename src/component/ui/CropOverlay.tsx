/** Crop frame over the whole image: handles, rule of thirds and dimmed surroundings (IM-10). */
import { type PointerEvent, useEffect, useRef } from 'react';
import type { Crop } from '../hooks/useCrop';
import type { Viewport } from '../hooks/useViewport';
import { cropHandles, type CropDrag, startCropDrag, updateCropDrag } from '../interaction/crop';
import type { Labels } from '../labels';

/** Half of the 28px touch target of a handle. */
const REACH = 14;

interface Props {
  crop: Crop;
  viewport: Viewport;
  labels: Labels;
}

export function CropOverlay({ crop, viewport, labels }: Props) {
  const ref = useRef<SVGSVGElement>(null);
  const drag = useRef<CropDrag | null>(null);
  const { frame } = crop;
  const { imageSize, stage, placement } = viewport;

  useEffect(() => ref.current?.focus({ preventScroll: true }), []);

  const toImage = (event: PointerEvent<SVGSVGElement>) => {
    const bounds = event.currentTarget.getBoundingClientRect();
    return viewport.toImage({ x: event.clientX - bounds.left, y: event.clientY - bounds.top });
  };

  const a = viewport.toStage(frame);
  const b = viewport.toStage({ x: frame.x + frame.width, y: frame.y + frame.height });
  const left = Math.min(a.x, b.x);
  const top = Math.min(a.y, b.y);
  const width = Math.abs(b.x - a.x);
  const height = Math.abs(b.y - a.y);
  const hole = `M${left} ${top}h${width}v${height}h${-width}z`;

  return (
    <svg
      ref={ref}
      className="rim-crop"
      data-rim-crop=""
      tabIndex={0}
      role="group"
      aria-label={labels.cropArea}
      onPointerDown={(event) => {
        event.currentTarget.setPointerCapture?.(event.pointerId);
        event.currentTarget.focus({ preventScroll: true });
        drag.current = startCropDrag(toImage(event), frame, REACH / placement.zoom, imageSize);
      }}
      onPointerMove={(event) => {
        if (drag.current) crop.setFrame(updateCropDrag(drag.current, toImage(event), imageSize));
      }}
      onPointerUp={() => (drag.current = null)}
      onPointerCancel={() => (drag.current = null)}
    >
      <path className="rim-shade" d={`M0 0h${stage.width}v${stage.height}H0z${hole}`} />
      <rect className="rim-frame" x={left} y={top} width={width} height={height} />
      {[1, 2].map((third) => (
        <path
          key={third}
          className="rim-thirds"
          d={`M${left + (width * third) / 3} ${top}v${height}M${left} ${top + (height * third) / 3}h${width}`}
        />
      ))}
      {cropHandles(frame).map((handle) => {
        const { x, y } = viewport.toStage(handle);
        return <circle key={handle.id} className="rim-handle" cx={x} cy={y} r={6} />;
      })}
    </svg>
  );
}
