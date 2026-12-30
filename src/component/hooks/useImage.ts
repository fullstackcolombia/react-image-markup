/**
 * Loads `src` (IM-05). The result is tied to the request that produced it, so a stale load that
 * arrives late is never shown. `loadImage` revokes its own object URLs.
 */
import { useCallback, useEffect, useMemo, useState } from 'react';
import { type CrossOrigin, loadImage } from '../../core/load-image';
import { useLatest } from './useLatest';
import type { Size } from '../../core/types';

const NO_IMAGE: Size = { width: 1, height: 1 };

export type ImageStatus = 'loading' | 'ready' | 'error';

export function useImage(
  src: string | Blob,
  crossOrigin: CrossOrigin | undefined,
  onError: ((error: Error) => void) | undefined,
) {
  const [attempt, setAttempt] = useState(0);
  const request = useMemo(() => ({ src, crossOrigin, attempt }), [src, crossOrigin, attempt]);
  const [result, setResult] = useState<{
    request: typeof request;
    image: HTMLImageElement | null;
  } | null>(null);
  const onErrorRef = useLatest(onError);

  useEffect(() => {
    let stale = false;
    loadImage(request.src, request.crossOrigin).then(
      (image) => {
        if (!stale) setResult({ request, image });
      },
      (error: Error) => {
        if (stale) return;
        setResult({ request, image: null });
        onErrorRef.current?.(error);
      },
    );
    return () => {
      stale = true;
    };
  }, [request, onErrorRef]);

  const current = result?.request === request ? result : null;
  const status: ImageStatus = !current ? 'loading' : current.image ? 'ready' : 'error';
  const retry = useCallback(() => setAttempt((value) => value + 1), []);
  const image = current?.image ?? null;
  const size = useMemo(
    () => (image ? { width: image.naturalWidth, height: image.naturalHeight } : NO_IMAGE),
    [image],
  );
  return { status, image, size, retry };
}
