/**
 * Undo history of the document, controlled or not (IM-07).
 *
 * The visible history is derived from the stored one plus `src` and `value`: while `value` equals
 * what was last emitted the history is kept (so the echo of `onChange` is harmless); any other
 * `value`, or a new `src` when uncontrolled, starts a fresh one.
 */
import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import { createDocument } from '../../core/document';
import {
  createHistory,
  type HistoryAction,
  type HistoryState,
  historyReducer,
  isEqual,
} from '../../core/history';
import type { MarkupDocument } from '../../core/types';
import { useLatest } from './useLatest';

interface Source {
  src: string | Blob;
  value: MarkupDocument | undefined;
  defaultValue: MarkupDocument | undefined;
}

interface Stored {
  src: string | Blob;
  history: HistoryState<MarkupDocument>;
}

const EMPTY = createDocument();

function resolve(stored: Stored | null, { src, value, defaultValue }: Source) {
  const controlled = value !== undefined;
  if (stored && (controlled ? isEqual(value, stored.history.present) : stored.src === src)) {
    return stored.history;
  }
  return createHistory(value ?? defaultValue ?? EMPTY);
}

function createStore() {
  let stored: Stored | null = null;
  const listeners = new Set<() => void>();
  return {
    get: () => stored,
    set(next: Stored) {
      stored = next;
      listeners.forEach((listener) => listener());
    },
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}

export function useDocumentHistory(
  source: Source,
  onChange: ((doc: MarkupDocument) => void) | undefined,
) {
  const [store] = useState(createStore);
  const stored = useSyncExternalStore(store.subscribe, store.get, store.get);
  const history = resolve(stored, source);
  const latest = useLatest({ source, onChange });
  const { src, value } = source;

  // Forgets a history that was replaced; otherwise going back to its `value` or `src` revives it.
  // Only a prop change counts: until a slow parent echoes `onChange`, the old `value` is expected.
  useEffect(() => {
    const current = store.get();
    if (!current) return;
    const history = resolve(current, latest.current.source);
    if (history !== current.history) store.set({ src, history });
  }, [store, latest, src, value]);

  /** Applies an action synchronously and reports the document if it changed. */
  const apply = useCallback(
    (action: HistoryAction<MarkupDocument>) => {
      const { source: now, onChange: emit } = latest.current;
      const before = resolve(store.get(), now);
      const after = historyReducer(before, action);
      if (after === before) return;
      store.set({ src: now.src, history: after });
      if (after.present !== before.present) emit?.(after.present);
    },
    [store, latest],
  );

  /** The committed document as of this instant, even between renders. */
  const getDocument = useCallback(
    () => resolve(store.get(), latest.current.source).present,
    [store, latest],
  );

  return {
    doc: history.draft ?? history.present,
    canUndo: history.past.length > 0,
    canRedo: history.future.length > 0,
    apply,
    getDocument,
  };
}

export type DocumentHistory = ReturnType<typeof useDocumentHistory>;
