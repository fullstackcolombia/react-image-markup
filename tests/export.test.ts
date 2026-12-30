import { afterEach, describe, expect, it, vi } from 'vitest';
import { createDocument } from '../src/core/document';
import { ImageMarkupError } from '../src/core/errors';
import { exportImage, renderMarkup } from '../src/core/export';
import { loadImage } from '../src/core/load-image';
import { createMockContext } from './mock-canvas';

const image = { naturalWidth: 800, naturalHeight: 600 } as HTMLImageElement;

function stubCanvas(toBlob: (done: (blob: Blob | null) => void) => void) {
  const mock = createMockContext();
  const canvas = { width: 0, height: 0, getContext: () => mock.ctx, toBlob };
  vi.stubGlobal('document', { createElement: () => canvas });
  return { ...mock, canvas };
}

function stubImage(succeeds: boolean) {
  const instances: { crossOrigin?: string; src?: string }[] = [];
  class FakeImage {
    naturalWidth = 800;
    naturalHeight = 600;
    crossOrigin?: string;
    onload: (() => void) | null = null;
    onerror: ((event: string) => void) | null = null;
    #src = '';
    constructor() {
      instances.push(this);
    }
    get src() {
      return this.#src;
    }
    set src(value: string) {
      this.#src = value;
      queueMicrotask(() => (succeeds ? this.onload?.() : this.onerror?.('error')));
    }
  }
  vi.stubGlobal('Image', FakeImage);
  return instances;
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('exportImage', () => {
  it('sizes the canvas and fills JPEG white before drawing', async () => {
    const blob = new Blob();
    const { calls, canvas, names } = stubCanvas((done) => done(blob));
    const options = { type: 'image/jpeg', maxWidth: 400 } as const;
    await expect(exportImage(image, createDocument(), options)).resolves.toBe(blob);
    expect(canvas).toMatchObject({ width: 400, height: 300 });
    expect(calls[0]).toMatchObject({ name: 'fillRect', fillStyle: '#ffffff' });
    expect(names().indexOf('fillRect')).toBeLessThan(names().indexOf('drawImage'));
  });

  it('keeps PNG transparent', async () => {
    const { names } = stubCanvas((done) => done(new Blob()));
    await exportImage(image, createDocument());
    expect(names()).not.toContain('fillRect');
  });

  it('reports a canvas tainted by CORS', async () => {
    stubCanvas(() => {
      throw Object.assign(new Error('tainted'), { name: 'SecurityError' });
    });
    await expect(exportImage(image, createDocument())).rejects.toMatchObject({
      code: 'tainted-canvas',
    });
  });

  it('reports an empty result', async () => {
    stubCanvas((done) => done(null));
    await expect(exportImage(image, createDocument())).rejects.toMatchObject({
      code: 'export-failed',
    });
  });
});

describe('loadImage and renderMarkup', () => {
  it('loads a Blob and revokes its object URL', async () => {
    stubImage(true);
    const revoke = vi.spyOn(URL, 'revokeObjectURL');
    const loaded = await loadImage(new Blob(['x']));
    expect(loaded.src).toMatch(/^blob:/);
    expect(revoke).toHaveBeenCalledWith(loaded.src);
  });

  it('requests remote images with CORS and exports them', async () => {
    const instances = stubImage(true);
    stubCanvas((done) => done(new Blob()));
    await expect(renderMarkup('https://x.test/a.png', createDocument())).resolves.toBeInstanceOf(
      Blob,
    );
    expect(instances[0]?.crossOrigin).toBe('anonymous');
  });

  it('rejects with a typed error when loading fails', async () => {
    stubImage(false);
    const error = await loadImage('missing.png').catch((reason: unknown) => reason);
    expect(error).toBeInstanceOf(ImageMarkupError);
    expect(error).toMatchObject({ code: 'load-failed' });
  });

  it('fails clearly outside a browser', async () => {
    await expect(loadImage('a.png')).rejects.toMatchObject({ code: 'unsupported-environment' });
  });
});
