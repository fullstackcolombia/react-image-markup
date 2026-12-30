import { useEffect, useState, useSyncExternalStore } from 'react';
import type { Size } from '../../core/types';

/** Callback ref plus the element it is attached to and its CSS size. */
export function useElementSize() {
  const [element, setElement] = useState<HTMLElement | null>(null);
  const [size, setSize] = useState<Size>({ width: 0, height: 0 });
  useEffect(() => {
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => {
      if (!entry) return;
      const { width, height } = entry.contentRect;
      setSize({ width, height });
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [element]);
  return { setElement, element, size };
}

function subscribeResize(notify: () => void) {
  window.addEventListener('resize', notify);
  return () => window.removeEventListener('resize', notify);
}

/** Follows browser zoom and moves between screens. */
export const useDevicePixelRatio = () =>
  useSyncExternalStore(
    subscribeResize,
    () => window.devicePixelRatio || 1,
    () => 1,
  );
