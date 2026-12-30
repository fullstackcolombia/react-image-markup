/** Immutable undo/redo (IM-03). A drag is any number of `preview`s closed by one `commit`. */

export const HISTORY_LIMIT = 100;

export interface HistoryState<T> {
  past: readonly T[];
  present: T;
  future: readonly T[];
  /** Uncommitted value shown while an interaction is in progress. */
  draft: T | null;
}

export type HistoryAction<T> =
  | { type: 'preview'; value: T }
  | { type: 'commit'; value?: T }
  | { type: 'cancel' }
  | { type: 'undo' }
  | { type: 'redo' }
  | { type: 'reset'; value: T };

export function createHistory<T>(present: T): HistoryState<T> {
  return { past: [], present, future: [], draft: null };
}

/** Structural equality for JSON-like values. */
export function isEqual(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if (typeof a !== 'object' || typeof b !== 'object' || a === null || b === null) return false;
  const keys = Object.keys(a);
  return (
    keys.length === Object.keys(b).length &&
    keys.every((key) =>
      isEqual((a as Record<string, unknown>)[key], (b as Record<string, unknown>)[key]),
    )
  );
}

export function historyReducer<T>(
  state: HistoryState<T>,
  action: HistoryAction<T>,
): HistoryState<T> {
  const { past, present, future, draft } = state;
  switch (action.type) {
    case 'preview':
      return { ...state, draft: action.value };
    case 'commit': {
      const next = action.value ?? draft;
      if (next === null || isEqual(next, present)) {
        return draft === null ? state : { ...state, draft: null };
      }
      return {
        past: [...past, present].slice(-HISTORY_LIMIT),
        present: next,
        future: [],
        draft: null,
      };
    }
    case 'cancel':
      return draft === null ? state : { ...state, draft: null };
    case 'undo': {
      if (draft !== null) return { ...state, draft: null };
      const previous = past.at(-1);
      if (previous === undefined) return state;
      return {
        past: past.slice(0, -1),
        present: previous,
        future: [present, ...future],
        draft: null,
      };
    }
    case 'redo': {
      if (draft !== null) return state;
      const [next, ...rest] = future;
      if (next === undefined) return state;
      return { past: [...past, present], present: next, future: rest, draft: null };
    }
    case 'reset':
      return createHistory(action.value);
  }
}
