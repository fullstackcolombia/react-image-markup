/** Public types of the `<ImageMarkup>` component (IM-05, IM-11). */
import type { CSSProperties } from 'react';
import type { CrossOrigin } from '../core/load-image';
import type { ExportOptions, MarkupDocument, ToolId } from '../core/types';
import type { Labels, Locale } from './labels';

export interface ImageMarkupProps {
  /** URL, data URL, `File` or `Blob`. */
  src: string | Blob;
  /** Controlled document. A value other than the last emitted one restarts the undo history. */
  value?: MarkupDocument;
  /** Initial document when uncontrolled. */
  defaultValue?: MarkupDocument;
  /** Called once per finished action, never while dragging. */
  onChange?: (doc: MarkupDocument) => void;
  /** Without it there is no Save button. */
  onSave?: (result: { blob: Blob; document: MarkupDocument }) => void | Promise<void>;
  onError?: (error: Error) => void;
  /** Order and subset of the toolbar. `crop` also brings the Rotate button. */
  tools?: ToolId[];
  defaultTool?: ToolId;
  colors?: string[];
  exportOptions?: ExportOptions;
  theme?: 'light' | 'dark' | 'auto';
  locale?: Locale;
  labels?: Partial<Labels>;
  readOnly?: boolean;
  /** Required to export images from another origin. */
  crossOrigin?: CrossOrigin;
  className?: string;
  style?: CSSProperties;
}

export interface ImageMarkupHandle {
  toBlob(options?: ExportOptions): Promise<Blob>;
  toDataURL(options?: ExportOptions): Promise<string>;
  getDocument(): MarkupDocument;
  undo(): void;
  redo(): void;
  /** Removes every shape, as one undoable step. */
  clear(): void;
}
