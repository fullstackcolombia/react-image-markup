/** jsdom stand-ins and helpers shared by the component tests. */
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { createRef, StrictMode } from 'react';
import { afterEach, beforeEach, expect, vi } from 'vitest';
import { ImageMarkup } from '../src/component/ImageMarkup';
import type { ImageMarkupHandle, ImageMarkupProps } from '../src/component/types';
import { createMockContext } from './mock-canvas';

export const pending: (() => void)[] = [];

class FakeImage {
  naturalWidth = 400;
  naturalHeight = 300;
  onload: (() => void) | null = null;
  onerror: ((event: string) => void) | null = null;
  #src = '';
  get src() {
    return this.#src;
  }
  set src(value: string) {
    this.#src = value;
    const settle = () => (value.includes('bad') ? this.onerror?.('error') : this.onload?.());
    if (value.includes('slow')) pending.push(settle);
    else queueMicrotask(settle);
  }
}

class FakeResizeObserver {
  constructor(private callback: ResizeObserverCallback) {}
  observe() {
    const entry = { contentRect: { width: 432, height: 332 } } as ResizeObserverEntry;
    this.callback([entry], this as unknown as ResizeObserver);
  }
  disconnect() {}
  unobserve() {}
}

beforeEach(() => {
  vi.stubGlobal('Image', FakeImage);
  vi.stubGlobal('ResizeObserver', FakeResizeObserver);
  const { ctx } = createMockContext();
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(ctx as never);
  vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation((done) => done(new Blob()));
});

afterEach(() => {
  cleanup();
  pending.length = 0;
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

export const button = (name: string) => screen.getByRole<HTMLButtonElement>('button', { name });
export const stage = () => screen.getByRole('application');
export const ready = () => waitFor(() => expect(button('Arrow').disabled).toBe(false));

/** The 400x300 image sits at (16, 16) at zoom 1 in the 432x332 stage. */
export function drag(from: number, to: number) {
  fireEvent.pointerDown(stage(), { pointerId: 1, clientX: from, clientY: from, button: 0 });
  fireEvent.pointerMove(stage(), { pointerId: 1, clientX: (from + to) / 2, clientY: to });
  fireEvent.pointerMove(stage(), { pointerId: 1, clientX: to, clientY: to });
  fireEvent.pointerUp(stage(), { pointerId: 1 });
}

export async function setup(props: Partial<ImageMarkupProps> = {}) {
  const ref = createRef<ImageMarkupHandle>();
  const view = render(
    <StrictMode>
      <ImageMarkup ref={ref} src="a.png" {...props} />
    </StrictMode>,
  );
  await ready();
  return { ref, view, count: () => ref.current!.getDocument().shapes.length };
}
