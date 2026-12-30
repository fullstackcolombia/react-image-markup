export type ImageMarkupErrorCode =
  'load-failed' | 'tainted-canvas' | 'export-failed' | 'unsupported-environment';

/** Every failure raised by the library; branch on `code`, not on the message. */
export class ImageMarkupError extends Error {
  readonly code: ImageMarkupErrorCode;
  readonly cause?: unknown;

  constructor(code: ImageMarkupErrorCode, message: string, cause?: unknown) {
    super(message);
    this.name = 'ImageMarkupError';
    this.code = code;
    this.cause = cause;
  }
}
