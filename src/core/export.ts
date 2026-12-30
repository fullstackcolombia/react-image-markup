/** Flattens a document over its image into a bitmap (IM-04). */
import { createCanvas } from './canvas';
import { ImageMarkupError } from './errors';
import { loadImage } from './load-image';
import { drawDocument } from './render/draw-document';
import type { ExportOptions, MarkupDocument } from './types';
import { getOutputSize } from './view';

function toExportError(error: unknown): ImageMarkupError {
  if (error instanceof ImageMarkupError) return error;
  if (error instanceof Error && error.name === 'SecurityError') {
    return new ImageMarkupError(
      'tainted-canvas',
      'The browser blocked the export because the image comes from another origin without ' +
        'CORS. Serve it with Access-Control-Allow-Origin and set crossOrigin="anonymous".',
      error,
    );
  }
  return new ImageMarkupError('export-failed', 'The image could not be exported.', error);
}

/** Exports an already loaded image with the document applied. */
export function exportImage(
  image: HTMLImageElement,
  doc: MarkupDocument,
  { type = 'image/png', quality, maxWidth }: ExportOptions = {},
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    try {
      const size = { width: image.naturalWidth, height: image.naturalHeight };
      const output = getOutputSize(doc, size, maxWidth);
      const canvas = createCanvas(output.width, output.height);
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        throw new ImageMarkupError('export-failed', 'A 2D canvas context is not available.');
      }
      // JPEG has no alpha channel: transparent pixels would turn black.
      if (type === 'image/jpeg') {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, output.width, output.height);
      }
      drawDocument(ctx, doc, { ...size, image, createCanvas }, output.scale);
      canvas.toBlob(
        (blob) =>
          blob
            ? resolve(blob)
            : reject(toExportError(new Error('The canvas produced no data; it may be too large.'))),
        type,
        quality,
      );
    } catch (error) {
      reject(toExportError(error));
    }
  });
}

/**
 * Applies a saved document to an image without any UI. Remote images are requested with CORS
 * (`crossOrigin="anonymous"`), which exporting requires anyway.
 *
 * @param src URL, data URL, `File` or `Blob`.
 * @throws {ImageMarkupError} when the image cannot be loaded or exported.
 */
export async function renderMarkup(
  src: string | Blob,
  doc: MarkupDocument,
  options?: ExportOptions,
): Promise<Blob> {
  return exportImage(await loadImage(src, 'anonymous'), doc, options);
}
