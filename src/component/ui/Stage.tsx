/** Canvas, selection overlay and load states. */
import { useRef } from 'react';
import type { MarkupDocument } from '../../core/types';
import type { Crop } from '../hooks/useCrop';
import type { ImageStatus } from '../hooks/useImage';
import { usePaint } from '../hooks/usePaint';
import type { usePointerGestures } from '../hooks/usePointerGestures';
import { useDevicePixelRatio } from '../hooks/useElement';
import type { Editor } from '../hooks/useEditor';
import type { TextEditing } from '../hooks/useTextEditing';
import type { Viewport } from '../hooks/useViewport';
import { useWheel } from '../hooks/useWheel';
import type { Labels } from '../labels';
import { CropOverlay } from './CropOverlay';
import { SelectionControls, ZoomControls } from './FloatingControls';
import { SelectionOverlay } from './SelectionOverlay';
import { TextEditor } from './TextEditor';

interface Props {
  image: HTMLImageElement | null;
  status: ImageStatus;
  retry: () => void;
  doc: MarkupDocument;
  viewport: Viewport;
  editor: Editor;
  crop: Crop;
  text: TextEditing;
  gestures: ReturnType<typeof usePointerGestures>;
  labels: Labels;
  readOnly: boolean;
  panKey: boolean;
}

function cursorFor({ gestures, panKey, readOnly, editor }: Props): string {
  if (gestures.panning) return 'grabbing';
  if (panKey || readOnly) return 'grab';
  return editor.tool === 'select' ? 'default' : 'crosshair';
}

export function Stage(props: Props) {
  const { image, status, retry, doc, viewport, editor, gestures, labels, readOnly } = props;
  const { crop, text } = props;
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const ratio = useDevicePixelRatio();
  const { setElement, stage, transform, placement } = viewport;
  usePaint(canvasRef, { image, doc, stage, transform, placement, ratio });
  useWheel(viewport);

  return (
    <div className="rim-body">
      <div
        ref={setElement}
        className="rim-stage"
        data-rim-stage=""
        tabIndex={0}
        role="application"
        aria-label={labels.editor}
        // A read-only image at rest must not trap the page scroll on touch screens.
        style={{
          cursor: cursorFor(props),
          touchAction: readOnly && viewport.isFit ? 'auto' : 'none',
        }}
        {...(image ? gestures.handlers : {})}
      >
        <canvas ref={canvasRef} className="rim-canvas" />
        {image && editor.selected && !readOnly && (
          <SelectionOverlay shape={editor.selected} viewport={viewport} />
        )}
      </div>
      {image && crop.active && <CropOverlay crop={crop} viewport={viewport} labels={labels} />}
      {image && <TextEditor text={text} viewport={viewport} labels={labels} />}
      {status === 'loading' && (
        <div className="rim-status" role="status">
          <span className="rim-skeleton" />
          {labels.loading}
        </div>
      )}
      {status === 'error' && (
        <div className="rim-status" role="alert">
          {labels.loadFailed}
          <button type="button" className="rim-save" onClick={retry}>
            {labels.retry}
          </button>
        </div>
      )}
      {image && !crop.active && <ZoomControls viewport={viewport} labels={labels} />}
      {image && !readOnly && <SelectionControls editor={editor} labels={labels} />}
    </div>
  );
}
