/** Outline and handles of the selected shape; drawn above the canvas, never exported. */
import { shapeBounds } from '../../core/bounds';
import type { Shape } from '../../core/types';
import type { Viewport } from '../hooks/useViewport';
import { visibleHandles } from '../interaction/select';
import { measureText } from '../measure';

export function SelectionOverlay({ shape, viewport }: { shape: Shape; viewport: Viewport }) {
  const isLine = shape.type === 'arrow' || shape.type === 'line';
  const box = shapeBounds(shape, measureText);
  const a = viewport.toStage(box);
  const b = viewport.toStage({ x: box.x + box.width, y: box.y + box.height });
  return (
    <svg className="rim-overlay" aria-hidden="true">
      {!isLine && (
        <rect
          className="rim-outline"
          x={Math.min(a.x, b.x)}
          y={Math.min(a.y, b.y)}
          width={Math.abs(b.x - a.x)}
          height={Math.abs(b.y - a.y)}
        />
      )}
      {visibleHandles(shape, viewport.placement.zoom, measureText).map((handle) => {
        const { x, y } = viewport.toStage(handle);
        return <circle key={handle.id} className="rim-handle" cx={x} cy={y} r={4.5} />;
      })}
    </svg>
  );
}
