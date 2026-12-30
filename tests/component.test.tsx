// @vitest-environment jsdom
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { createRef, StrictMode, useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { createDocument } from '../src/core/document';
import { ImageMarkup } from '../src/component/ImageMarkup';
import type { ImageMarkupHandle } from '../src/component/types';
import type { MarkupDocument } from '../src/core/types';
import { button, drag, pending, ready, setup, stage } from './dom-harness';

describe('<ImageMarkup>', () => {
  it('emits once per finished drag, which is one undo step', async () => {
    const onChange = vi.fn();
    const { ref, count } = await setup({ onChange });
    drag(50, 150);
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(ref.current!.getDocument().shapes[0]).toMatchObject({
      type: 'arrow',
      x1: 34,
      y1: 34,
      x2: 134,
    });
    fireEvent.click(button('Undo'));
    expect(count()).toBe(0);
    fireEvent.click(button('Redo'));
    expect(count()).toBe(1);
    act(() => ref.current!.clear());
    expect(count()).toBe(0);
    expect(onChange).toHaveBeenCalledTimes(4);
  });

  it('creates nothing on a click or a cancelled drag', async () => {
    const onChange = vi.fn();
    const { count } = await setup({ onChange });
    drag(50, 50);
    fireEvent.pointerDown(stage(), { pointerId: 1, clientX: 50, clientY: 50, button: 0 });
    fireEvent.pointerMove(stage(), { pointerId: 1, clientX: 90, clientY: 90 });
    fireEvent.keyDown(stage(), { key: 'Escape' });
    fireEvent.pointerUp(stage(), { pointerId: 1 });
    expect(count()).toBe(0);
    expect(onChange).not.toHaveBeenCalled();
  });

  it('keeps the history when a controlled value echoes, and restarts it otherwise', async () => {
    const ref = createRef<ImageMarkupHandle>();
    let replace: (doc: MarkupDocument) => void = () => {};
    function Controlled() {
      const [value, setValue] = useState(createDocument);
      replace = setValue;
      // A structural copy, like a value coming back from storage.
      return (
        <ImageMarkup
          ref={ref}
          src="a.png"
          value={value}
          onChange={(doc) => setValue(structuredClone(doc))}
        />
      );
    }
    render(<Controlled />);
    await ready();
    drag(50, 150);
    drag(200, 250);
    expect(button('Undo').disabled).toBe(false);
    fireEvent.click(button('Undo'));
    expect(ref.current!.getDocument().shapes).toHaveLength(1);
    expect(button('Redo').disabled).toBe(false);

    act(() => replace({ ...createDocument(), rotation: 90 }));
    expect(button('Undo').disabled).toBe(true);
    expect(button('Redo').disabled).toBe(true);
    expect(ref.current!.getDocument().rotation).toBe(90);
  });

  it('starts over on a new src and ignores a late load of the old one', async () => {
    const onChange = vi.fn();
    const { view } = await setup({ onChange });
    drag(50, 150);
    view.rerender(
      <StrictMode>
        <ImageMarkup src="slow.png" />
      </StrictMode>,
    );
    expect(screen.getByRole('status').textContent).toContain('Loading');
    view.rerender(
      <StrictMode>
        <ImageMarkup src="bad.png" />
      </StrictMode>,
    );
    await screen.findByRole('alert');
    act(() => pending.forEach((settle) => settle()));
    expect(screen.getByRole('alert').textContent).toContain('could not be loaded');
    expect(button('Retry')).toBeTruthy();
    expect(button('Undo').disabled).toBe(true);
  });

  it('translates, overrides labels and filters tools', async () => {
    render(
      <ImageMarkup
        src="a.png"
        locale="es"
        labels={{ arrow: 'Señalar' }}
        tools={['arrow', 'text', 'pen']}
      />,
    );
    await waitFor(() => expect(button('Señalar').disabled).toBe(false));
    expect(button('Señalar').getAttribute('aria-pressed')).toBe('true');
    expect(button('Lápiz')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Rectángulo' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Guardar' })).toBeNull();
  });

  it('disables Save while pending and reports its failure', async () => {
    let fail: (error: Error) => void = () => {};
    const onSave = vi.fn(() => new Promise<void>((_, reject) => (fail = reject)));
    const onError = vi.fn();
    await setup({ onSave, onError });
    fireEvent.click(button('Save'));
    expect(button('Saving…').disabled).toBe(true);
    await waitFor(() => expect(onSave).toHaveBeenCalled());
    await act(async () => fail(new Error('offline')));
    expect(onError).toHaveBeenCalledWith(expect.objectContaining({ message: 'offline' }));
    expect(button('Save').disabled).toBe(false);
    expect(screen.getByRole('alert').textContent).toContain('could not be saved');
  });

  it('only pans when read only', async () => {
    const ref = createRef<ImageMarkupHandle>();
    render(<ImageMarkup ref={ref} src="a.png" readOnly />);
    await waitFor(() => expect(screen.queryByRole('status')?.textContent).not.toContain('Loading'));
    drag(50, 150);
    expect(ref.current!.getDocument().shapes).toHaveLength(0);
    expect(screen.queryByRole('toolbar')).toBeNull();
  });
});
