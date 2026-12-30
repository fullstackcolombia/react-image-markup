/**
 * `<ImageMarkup>` (IM-05 to IM-13): composes the hooks and the UI, nothing else.
 */
import { forwardRef, useImperativeHandle, useMemo, useState } from 'react';
import { useAnnouncer } from './hooks/useAnnouncer';
import { useCrop } from './hooks/useCrop';
import { useDocumentHistory } from './hooks/useDocumentHistory';
import { useEditor } from './hooks/useEditor';
import { useExport } from './hooks/useExport';
import { useFocusRescue } from './hooks/useFocusRescue';
import { useImage } from './hooks/useImage';
import { usePointerGestures } from './hooks/usePointerGestures';
import { useShortcuts } from './hooks/useShortcuts';
import { useTextEditing } from './hooks/useTextEditing';
import { useViewport } from './hooks/useViewport';
import { LABELS } from './labels';
import type { ImageMarkupHandle, ImageMarkupProps } from './types';
import { CropBar } from './ui/CropBar';
import { Stage } from './ui/Stage';
import { Toolbar } from './ui/Toolbar';

export const ImageMarkup = forwardRef<ImageMarkupHandle, ImageMarkupProps>(
  function ImageMarkup(props, ref) {
    const { src, value, defaultValue, onChange, onSave, onError, readOnly = false } = props;
    const { locale = 'en', theme = 'auto', className, style } = props;
    const labels = useMemo(() => ({ ...LABELS[locale], ...props.labels }), [locale, props.labels]);
    const { message, announce } = useAnnouncer(labels);

    const { status, image, size: imageSize, retry } = useImage(src, props.crossOrigin, onError);
    const history = useDocumentHistory({ src, value, defaultValue }, onChange);
    const editor = useEditor(history, imageSize, props, announce);
    const crop = useCrop({ history, editor, imageSize, readOnly, announce });
    const text = useTextEditing({ src, history, editor, imageSize, readOnly, announce });

    // Cropping shows the whole image; the text being written is drawn by its field instead.
    const writing = text.session?.shape.id;
    const shownDoc = useMemo(() => {
      const doc = crop.active ? { ...history.doc, crop: null } : history.doc;
      if (!writing) return doc;
      return { ...doc, shapes: doc.shapes.filter((shape) => shape.id !== writing) };
    }, [history.doc, crop.active, writing]);
    const viewport = useViewport(image, imageSize, shownDoc, crop.active);

    const [panKey, setPanKey] = useState(false);
    const gestures = usePointerGestures({
      history,
      editor,
      viewport,
      readOnly,
      panKey,
      text,
      announce,
    });
    const keys = useShortcuts(
      {
        editor,
        crop,
        text,
        readOnly,
        isDragging: gestures.isDragging,
        cancel: gestures.cancel,
        unit: 1 / viewport.placement.zoom,
      },
      setPanKey,
    );
    const rescueFocus = useFocusRescue();
    const output = useExport({
      image,
      getDocument: history.getDocument,
      exportOptions: props.exportOptions,
      onSave,
      onError,
    });

    useImperativeHandle(
      ref,
      () => ({
        toBlob: output.toBlob,
        toDataURL: output.toDataURL,
        getDocument: history.getDocument,
        undo: editor.undo,
        redo: editor.redo,
        clear: editor.clear,
      }),
      [output.toBlob, output.toDataURL, history.getDocument, editor],
    );

    return (
      <div
        className={className ? `rim-root ${className}` : 'rim-root'}
        style={style}
        data-theme={theme}
        lang={locale}
        onClick={rescueFocus}
        {...keys}
      >
        <Toolbar
          editor={editor}
          labels={labels}
          readOnly={readOnly}
          disabled={!image}
          canUndo={history.canUndo}
          canRedo={history.canRedo}
          save={onSave ? { saving: output.saving, run: () => void output.save() } : null}
        />
        {output.failed && (
          <div className="rim-error" role="alert">
            {labels.saveFailed}
          </div>
        )}
        <Stage
          image={image}
          status={status}
          retry={retry}
          doc={shownDoc}
          viewport={viewport}
          editor={editor}
          crop={crop}
          text={text}
          gestures={gestures}
          labels={labels}
          readOnly={readOnly}
          panKey={panKey}
        />
        {image && crop.active && <CropBar crop={crop} labels={labels} />}
        <div className="rim-sr-only" aria-live="polite" aria-atomic="true">
          {message}
        </div>
      </div>
    );
  },
);
