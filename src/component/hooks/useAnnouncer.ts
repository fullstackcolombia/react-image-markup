import { useCallback, useState } from 'react';
import type { Labels } from '../labels';

/** Text for an `aria-live` region (IM-12). Repeating a message still announces it. */
export function useAnnouncer(labels: Labels) {
  const [last, setLast] = useState<{ key: keyof Labels; turn: number } | null>(null);
  const announce = useCallback(
    (key: keyof Labels) => setLast((previous) => ({ key, turn: (previous?.turn ?? 0) + 1 })),
    [],
  );
  const message = last ? labels[last.key] + (last.turn % 2 ? '' : '\u00a0') : '';
  return { message, announce };
}

export type Announce = ReturnType<typeof useAnnouncer>['announce'];
