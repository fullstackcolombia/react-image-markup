import { useEffect } from 'react';
import { useLatest } from './useLatest';
import type { Viewport } from './useViewport';

/**
 * Ctrl/Cmd + wheel (and trackpad pinch) zooms at the cursor; a plain wheel pans a zoomed image and
 * otherwise scrolls the page. Attached natively because it must be able to `preventDefault`.
 */
export function useWheel(viewport: Viewport) {
  const latest = useLatest(viewport);
  const { element } = viewport;
  useEffect(() => {
    if (!element) return;
    const onWheel = (event: WheelEvent) => {
      const { placement, zoom, setPlacement, isFit } = latest.current;
      if (event.ctrlKey || event.metaKey) {
        event.preventDefault();
        const bounds = element.getBoundingClientRect();
        const delta = Math.max(-50, Math.min(50, event.deltaY));
        zoom(Math.exp(-delta * 0.005), {
          x: event.clientX - bounds.left,
          y: event.clientY - bounds.top,
        });
        return;
      }
      if (isFit) return;
      event.preventDefault();
      const horizontal = event.shiftKey && event.deltaX === 0;
      setPlacement({
        zoom: placement.zoom,
        x: placement.x - (horizontal ? event.deltaY : event.deltaX),
        y: placement.y - (horizontal ? 0 : event.deltaY),
      });
    };
    element.addEventListener('wheel', onWheel, { passive: false });
    return () => element.removeEventListener('wheel', onWheel);
  }, [element, latest]);
}
