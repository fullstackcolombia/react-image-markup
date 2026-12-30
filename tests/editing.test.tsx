// @vitest-environment jsdom
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { createRef } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { ImageMarkup } from '../src/component/ImageMarkup';
import type { ImageMarkupHandle } from '../src/component/types';
import { button, drag, setup, stage } from './dom-harness';

const key = (name: string, init: object = {}, on: Element = stage()) =>
  fireEvent.keyDown(on, { key: name, ...init });

function click(x: number, y: number) {
  fireEvent.pointerDown(stage(), { pointerId: 1, clientX: x, clientY: y, button: 0 });
  fireEvent.pointerUp(stage(), { pointerId: 1 });
}

const field = () => screen.queryByRole<HTMLTextAreaElement>('textbox');
const type = (value: string) => fireEvent.change(field()!, { target: { value } });
const confirm = () => fireEvent.keyDown(field()!, { key: 'Enter', ctrlKey: true });

describe('text and steps', () => {
  it('writes, edits and empties a text, one history step each', async () => {
    const onChange = vi.fn();
    const { ref, count } = await setup({ onChange, defaultTool: 'text' });
    click(100, 100);
    type('Hello\nworld  ');
    expect(onChange).not.toHaveBeenCalled();
    confirm();
    expect(ref.current!.getDocument().shapes[0]).toMatchObject({
      type: 'text',
      text: 'Hello\nworld',
    });
    expect(onChange).toHaveBeenCalledTimes(1);

    key('Enter');
    type('Changed');
    fireEvent.blur(field()!);
    expect(ref.current!.getDocument().shapes[0]).toMatchObject({ text: 'Changed' });
    expect(onChange).toHaveBeenCalledTimes(2);

    key('Enter');
    type('   ');
    confirm();
    expect(count()).toBe(0);
    act(() => ref.current!.undo());
    expect(ref.current!.getDocument().shapes[0]).toMatchObject({ text: 'Changed' });
  });

  it('stores nothing for empty or cancelled text and respects IME composition', async () => {
    const onChange = vi.fn();
    await setup({ onChange, defaultTool: 'text' });
    click(100, 100);
    confirm();
    click(100, 100);
    type('no');
    fireEvent.keyDown(field()!, { key: 'Escape', keyCode: 229 });
    expect(field()).not.toBeNull();
    key('Escape', {}, field()!);
    expect(field()).toBeNull();
    expect(onChange).not.toHaveBeenCalled();
  });

  it('keeps letters and arrows for the field while typing', async () => {
    await setup({ defaultTool: 'text' });
    click(100, 100);
    key('r', {}, field()!);
    key('Backspace', {}, field()!);
    expect(button('Text').getAttribute('aria-pressed')).toBe('true');
  });

  it('turns new text upright on a rotated image', async () => {
    const { ref } = await setup({ defaultTool: 'text' });
    fireEvent.click(button('Rotate 90°'));
    click(200, 150);
    type('up');
    confirm();
    expect(ref.current!.getDocument().shapes[0]).toMatchObject({ angle: 270 });
  });

  it('numbers steps after the highest one', async () => {
    const { ref } = await setup({ defaultTool: 'step' });
    click(50, 50);
    click(150, 50);
    act(() => ref.current!.undo());
    click(250, 50);
    const values = ref.current!.getDocument().shapes.map((s) => (s.type === 'step' ? s.value : 0));
    expect(values).toEqual([1, 2]);
  });
});

describe('redact and crop', () => {
  it('redacts in black and remembers its own color', async () => {
    const { ref } = await setup({ defaultTool: 'redact' });
    drag(50, 150);
    expect(ref.current!.getDocument().shapes[0]).toMatchObject({ stroke: '#111111' });
    key('a');
    expect(button('Red').getAttribute('aria-pressed')).toBe('true');
    key('b');
    fireEvent.click(button('Blue'));
    key('a');
    expect(button('Red').getAttribute('aria-pressed')).toBe('true');
    key('b');
    expect(button('Blue').getAttribute('aria-pressed')).toBe('true');
  });

  it('applies a crop as one step and cancels without touching the document', async () => {
    const onChange = vi.fn();
    const { ref } = await setup({ onChange });
    key('c');
    const area = () => screen.getByRole('group', { name: /Crop area/ });
    const frame = (from: number, to: number) => {
      fireEvent.pointerDown(area(), { pointerId: 1, clientX: from, clientY: from });
      fireEvent.pointerMove(area(), { pointerId: 1, clientX: to, clientY: to });
      fireEvent.pointerUp(area(), { pointerId: 1 });
    };
    frame(56, 156);
    key('Escape', {}, area());
    expect(onChange).not.toHaveBeenCalled();
    expect(button('Arrow').getAttribute('aria-pressed')).toBe('true');

    key('c');
    frame(56, 156);
    key('Enter', {}, area());
    expect(ref.current!.getDocument().crop).toEqual({ x: 40, y: 40, width: 100, height: 100 });
    expect(onChange).toHaveBeenCalledTimes(1);

    key('c');
    fireEvent.click(button('Reset'));
    fireEvent.click(button('Apply'));
    expect(ref.current!.getDocument().crop).toBeNull();
    act(() => ref.current!.undo());
    expect(ref.current!.getDocument().crop).not.toBeNull();
  });
});

describe('keyboard and accessibility', () => {
  it('rounds stored coordinates to two decimals', async () => {
    const { ref } = await setup();
    drag(50.123456, 150.987654);
    expect(ref.current!.getDocument().shapes[0]).toMatchObject({ x1: 34.12, x2: 134.99 });
  });

  it('announces actions and switches tools only with focus inside', async () => {
    const { view } = await setup();
    drag(50, 150);
    const live = view.container.querySelector('[aria-live]')!;
    expect(live.textContent).toContain('Shape added');
    key('z', { ctrlKey: true });
    expect(live.textContent).toContain('Undone');
    key('y', { ctrlKey: true });
    expect(live.textContent).toContain('Redone');
    key('r', {}, document.body);
    key('r', { ctrlKey: true });
    expect(button('Arrow').getAttribute('aria-pressed')).toBe('true');
    key('r');
    expect(button('Rectangle').getAttribute('aria-pressed')).toBe('true');
  });

  it('has one tab stop in the toolbar, moved with the arrows', async () => {
    await setup();
    const toolbar = screen.getByRole('toolbar');
    const stops = () => [...toolbar.querySelectorAll('button')].filter((b) => b.tabIndex === 0);
    expect(stops()).toHaveLength(1);
    button('Select').focus();
    fireEvent.keyDown(button('Select'), { key: 'ArrowRight' });
    expect(document.activeElement).toBe(button('Arrow'));
    expect(stops()).toEqual([button('Arrow')]);
  });

  it('keeps two instances apart', async () => {
    const first = createRef<ImageMarkupHandle>();
    const second = createRef<ImageMarkupHandle>();
    render(
      <>
        <ImageMarkup ref={first} src="a.png" />
        <ImageMarkup ref={second} src="b.png" />
      </>,
    );
    const stages = () => screen.getAllByRole('application');
    await waitFor(() => expect(screen.queryByText('Loading image…')).toBeNull());
    fireEvent.keyDown(stages()[1]!, { key: 'r' });
    const pressed = screen
      .getAllByRole('button', { name: 'Rectangle' })
      .map((b) => b.getAttribute('aria-pressed'));
    expect(pressed).toEqual(['false', 'true']);
    expect(first.current!.getDocument().shapes).toHaveLength(0);
    expect(second.current!.getDocument().shapes).toHaveLength(0);
  });
});
