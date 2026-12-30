import { useLayoutEffect, useRef } from 'react';

/** A ref that always holds the last rendered value, for event handlers and async callbacks. */
export function useLatest<T>(value: T) {
  const ref = useRef(value);
  useLayoutEffect(() => {
    ref.current = value;
  });
  return ref;
}
