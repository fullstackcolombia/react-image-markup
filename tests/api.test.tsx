// @vitest-environment jsdom
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { createRef } from 'react';
import { describe, expect, it } from 'vitest';
import { ImageMarkup } from '../src/component/ImageMarkup';
import type { ImageMarkupHandle } from '../src/component/types';
import { createDocument } from '../src/core/document';
import { renderMarkup } from '../src/core/export';
import { button, drag, setup } from './dom-harness';

describe('public API', () => {
  it('shows an external value', async () => {
    const ref = createRef<ImageMarkupHandle>();
    const view = render(<ImageMarkup ref={ref} src="a.png" value={createDocument()} />);
    const value = { ...createDocument(), rotation: 180 as const };
    view.rerender(<ImageMarkup ref={ref} src="a.png" value={value} />);
    expect(ref.current!.getDocument()).toEqual(value);
  });

  it('keeps zoom but no editing when read only', async () => {
    render(<ImageMarkup src="a.png" readOnly defaultTool="crop" />);
    await waitFor(() => expect(screen.queryByText('Loading image…')).toBeNull());
    expect(screen.queryByRole('toolbar')).toBeNull();
    expect(screen.queryByRole('group', { name: /Crop/ })).toBeNull();
    fireEvent.click(button('Zoom in'));
    expect(screen.getByText('125%')).toBeTruthy();
  });

  it('shows the requested tools in the requested order', async () => {
    await setup({ tools: ['redact', 'arrow', 'redact'] });
    const names = [...screen.getByRole('toolbar').querySelectorAll('button')]
      .slice(0, 2)
      .map((item) => item.getAttribute('aria-label'));
    expect(names).toEqual(['Redact', 'Arrow']);
    expect(screen.queryByRole('button', { name: 'Rotate 90°' })).toBeNull();
    drag(50, 150);
  });

  it('renders a document without any interface', async () => {
    let blob: Blob | undefined;
    await act(async () => {
      blob = await renderMarkup('a.png', createDocument(), { maxWidth: 100 });
    });
    expect(blob).toBeInstanceOf(Blob);
  });
});
