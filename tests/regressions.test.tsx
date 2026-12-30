// @vitest-environment jsdom
import { act, fireEvent, render, screen } from '@testing-library/react';
import { createRef } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { ImageMarkup } from '../src/component/ImageMarkup';
import type { ImageMarkupHandle } from '../src/component/types';
import type { MarkupDocument } from '../src/core/types';
import { createDocument } from '../src/core/document';
import { button, drag, ready, setup, stage } from './dom-harness';

const down = (at: number) =>
  fireEvent.pointerDown(stage(), { pointerId: 1, clientX: at, clientY: at, button: 0 });
const move = (at: number) =>
  fireEvent.pointerMove(stage(), { pointerId: 1, clientX: at, clientY: at });
const up = () => fireEvent.pointerUp(stage(), { pointerId: 1 });

/** A controlled editor whose parent decides when to echo; one shape is already drawn. */
async function controlled() {
  const onChange = vi.fn<(doc: MarkupDocument) => void>();
  const empty = createDocument();
  const editor = (value: MarkupDocument) => (
    <ImageMarkup src="a.png" value={value} onChange={onChange} />
  );
  const view = render(editor(empty));
  await ready();
  drag(50, 150);
  return {
    empty,
    last: () => onChange.mock.lastCall![0],
    rerender: (value: MarkupDocument) => view.rerender(editor(value)),
  };
}

describe('replaced histories stay forgotten', () => {
  it('when an earlier value comes back', async () => {
    const { rerender, last } = await controlled();
    const drawn = last();
    rerender(drawn);
    expect(button('Undo').disabled).toBe(false);
    rerender({ ...createDocument(), rotation: 90 });
    rerender(drawn);
    expect(button('Undo').disabled).toBe(true);
  });

  it('when an earlier src comes back', async () => {
    const ref = createRef<ImageMarkupHandle>();
    const view = render(<ImageMarkup ref={ref} src="a.png" />);
    await ready();
    drag(50, 150);
    view.rerender(<ImageMarkup ref={ref} src="b.png" />);
    view.rerender(<ImageMarkup ref={ref} src="a.png" />);
    await ready();
    expect(ref.current!.getDocument().shapes).toEqual([]);
    expect(button('Undo').disabled).toBe(true);
  });
});

it('keeps the undo history when a slow parent echoes the change late', async () => {
  const { rerender, last, empty } = await controlled();
  const drawn = last();
  rerender(empty);
  rerender(drawn);
  expect(button('Undo').disabled).toBe(false);
});

it('cancels the stroke, not the previous shape, on undo while dragging', async () => {
  const { count } = await setup();
  drag(50, 150);
  down(200);
  move(260);
  fireEvent.keyDown(stage(), { key: 'z', ctrlKey: true });
  move(280);
  up();
  expect(count()).toBe(1);
  fireEvent.keyDown(stage(), { key: 'z', ctrlKey: true });
  expect(count()).toBe(0);
  expect(button('Redo').disabled).toBe(false);
});

it('does not lose the drag to an undo coming from the ref', async () => {
  const { ref, count } = await setup();
  drag(50, 150);
  down(200);
  move(260);
  act(() => ref.current!.undo());
  up();
  expect(count()).toBe(1);
});

it('ignores shapes drawn entirely outside the image', async () => {
  const { count } = await setup();
  drag(2, 12);
  expect(count()).toBe(0);
});

it('selects existing shapes from the keyboard', async () => {
  const { count } = await setup();
  drag(50, 100);
  drag(150, 250);
  fireEvent.keyDown(stage(), { key: 'Escape' });
  expect(screen.queryByRole('button', { name: 'Delete' })).toBeNull();
  fireEvent.keyDown(stage(), { key: 'j' });
  fireEvent.keyDown(stage(), { key: 'Delete' });
  expect(count()).toBe(1);
  fireEvent.keyDown(stage(), { key: 'k' });
  fireEvent.keyDown(stage(), { key: 'Delete' });
  expect(count()).toBe(0);
});
