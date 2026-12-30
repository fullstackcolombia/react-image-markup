import { describe, expect, it } from 'vitest';
import { createDocument } from '../src/core/document';
import {
  createHistory,
  HISTORY_LIMIT,
  historyReducer,
  type HistoryAction,
} from '../src/core/history';

const run = (...actions: HistoryAction<number>[]) =>
  actions.reduce(historyReducer<number>, createHistory(0));

describe('history', () => {
  it('undoes and redoes', () => {
    const state = run({ type: 'commit', value: 1 }, { type: 'undo' });
    expect(state.present).toBe(0);
    expect(historyReducer(state, { type: 'redo' }).present).toBe(1);
  });

  it('drops the redo stack on a new action', () => {
    const state = run({ type: 'commit', value: 1 }, { type: 'undo' }, { type: 'commit', value: 2 });
    expect(state.future).toEqual([]);
  });

  it('records a whole drag as one step', () => {
    const state = run(
      { type: 'preview', value: 1 },
      { type: 'preview', value: 2 },
      { type: 'commit' },
    );
    expect(state).toMatchObject({ past: [0], present: 2, draft: null });
  });

  it('discards a cancelled drag', () => {
    expect(run({ type: 'preview', value: 1 }, { type: 'cancel' })).toEqual(createHistory(0));
  });

  it('ignores changes without a difference', () => {
    const initial = createHistory(createDocument());
    expect(historyReducer(initial, { type: 'commit', value: createDocument() })).toBe(initial);
    expect(run({ type: 'undo' }, { type: 'redo' }, { type: 'commit' })).toEqual(createHistory(0));
  });

  it('caps the undo stack and never mutates', () => {
    let state = createHistory(0);
    for (let value = 1; value <= HISTORY_LIMIT + 5; value += 1) {
      const before = state.past.length;
      const previous = state;
      state = historyReducer(state, { type: 'commit', value });
      expect(previous.past).toHaveLength(before);
    }
    expect(state.past).toHaveLength(HISTORY_LIMIT);
    expect(state.past[0]).toBe(5);
  });

  it('resets', () => {
    expect(run({ type: 'commit', value: 1 }, { type: 'reset', value: 9 })).toEqual(
      createHistory(9),
    );
  });
});
