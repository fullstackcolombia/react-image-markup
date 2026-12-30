// @vitest-environment node
import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { ImageMarkup } from '../src';

describe('server rendering', () => {
  it('imports and renders without a DOM', () => {
    expect(typeof window).toBe('undefined');
    const html = renderToString(createElement(ImageMarkup, { src: 'a.png', onSave: () => {} }));
    expect(html).toContain('rim-root');
    expect(html).toContain('Loading image');
  });
});
