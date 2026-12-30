/**
 * @fullstackcolombia/react-image-markup: annotate, redact and crop images.
 * Public entry point; see the README for usage.
 */
export { ImageMarkup } from './component/ImageMarkup';
export type { Labels, Locale } from './component/labels';
export type { ImageMarkupHandle, ImageMarkupProps } from './component/types';
export { createDocument } from './core/document';
export { ImageMarkupError, type ImageMarkupErrorCode } from './core/errors';
export { renderMarkup } from './core/export';
export type { CrossOrigin } from './core/load-image';
export type {
  BoxShape,
  CensorShape,
  ExportOptions,
  LineShape,
  MarkupDocument,
  PathShape,
  Rotation,
  Shape,
  ShapeBase,
  StepShape,
  TextShape,
  ToolId,
} from './core/types';
