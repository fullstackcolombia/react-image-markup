/** Export for the ref handle and the Save button (IM-11). */
import { useCallback, useState } from 'react';
import { ImageMarkupError } from '../../core/errors';
import { exportImage } from '../../core/export';
import type { ExportOptions, MarkupDocument } from '../../core/types';
import type { ImageMarkupProps } from '../types';
import { useLatest } from './useLatest';

interface Options {
  image: HTMLImageElement | null;
  getDocument: () => MarkupDocument;
  exportOptions: ExportOptions | undefined;
  onSave: ImageMarkupProps['onSave'];
  onError: ImageMarkupProps['onError'];
}

function toDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () =>
      reject(new ImageMarkupError('export-failed', 'The image could not be read.', reader.error));
    reader.readAsDataURL(blob);
  });
}

export function useExport(options: Options) {
  const latest = useLatest(options);
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);

  const toBlob = useCallback(
    (override?: ExportOptions) => {
      const { image, getDocument, exportOptions } = latest.current;
      if (!image) {
        return Promise.reject(
          new ImageMarkupError('export-failed', 'The image has not finished loading.'),
        );
      }
      return exportImage(image, getDocument(), { ...exportOptions, ...override });
    },
    [latest],
  );

  const toDataURL = useCallback(
    (override?: ExportOptions) => toBlob(override).then(toDataUrl),
    [toBlob],
  );

  const save = useCallback(async () => {
    const { onSave, onError, getDocument } = latest.current;
    if (!onSave) return;
    setSaving(true);
    setFailed(false);
    try {
      const document = getDocument();
      await onSave({ blob: await toBlob(), document });
    } catch (error) {
      setFailed(true);
      onError?.(error instanceof Error ? error : new Error(String(error)));
    } finally {
      setSaving(false);
    }
  }, [latest, toBlob]);

  return { toBlob, toDataURL, save, saving, failed };
}
