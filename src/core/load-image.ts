import { ImageMarkupError } from './errors';

export type CrossOrigin = 'anonymous' | 'use-credentials';

/**
 * Loads a URL, data URL, `File` or `Blob` into an image element. Object URLs created here are
 * revoked once the image has settled.
 *
 * @param crossOrigin Set it for remote URLs whose pixels will be exported.
 * @throws {ImageMarkupError} `load-failed` or `unsupported-environment`.
 */
export function loadImage(
  src: string | Blob,
  crossOrigin?: CrossOrigin,
): Promise<HTMLImageElement> {
  if (typeof Image === 'undefined') {
    return Promise.reject(
      new ImageMarkupError('unsupported-environment', 'Images can only be loaded in a browser.'),
    );
  }
  return new Promise((resolve, reject) => {
    const objectUrl = typeof src === 'string' ? null : URL.createObjectURL(src);
    const image = new Image();
    const settle = (error: unknown) => {
      if (objectUrl) URL.revokeObjectURL(objectUrl);
      image.onload = image.onerror = null;
      if (!error && image.naturalWidth > 0 && image.naturalHeight > 0) return resolve(image);
      reject(
        new ImageMarkupError(
          'load-failed',
          'The image could not be loaded. Check that the source is a valid image and, for ' +
            'another origin, that the server sends CORS headers.',
          error,
        ),
      );
    };
    image.onload = () => settle(null);
    image.onerror = (event) => settle(event);
    if (crossOrigin) image.crossOrigin = crossOrigin;
    image.src = objectUrl ?? (src as string);
  });
}
