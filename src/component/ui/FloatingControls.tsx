/** Controls laid over the stage: zoom, and actions for the selected shape. */
import type { Editor } from '../hooks/useEditor';
import type { Viewport } from '../hooks/useViewport';
import type { Labels } from '../labels';
import { IconButton } from './IconButton';

const ZOOM_STEP = 1.25;

export function ZoomControls({ viewport, labels }: { viewport: Viewport; labels: Labels }) {
  return (
    <div className="rim-floating rim-zoom">
      <IconButton
        icon="zoomOut"
        label={labels.zoomOut}
        onClick={() => viewport.zoom(1 / ZOOM_STEP)}
      />
      <output className="rim-zoom-value">{Math.round(viewport.placement.zoom * 100)}%</output>
      <IconButton icon="zoomIn" label={labels.zoomIn} onClick={() => viewport.zoom(ZOOM_STEP)} />
      <IconButton
        icon="zoomFit"
        label={labels.zoomFit}
        disabled={viewport.isFit}
        onClick={viewport.fit}
      />
    </div>
  );
}

export function SelectionControls({ editor, labels }: { editor: Editor; labels: Labels }) {
  if (!editor.selected) return null;
  return (
    <div className="rim-floating rim-selection-actions">
      <IconButton
        icon="duplicate"
        label={labels.duplicate}
        shortcut="Ctrl+D"
        onClick={editor.duplicate}
      />
      <IconButton icon="bringToFront" label={labels.bringToFront} onClick={editor.bringToFront} />
      <IconButton icon="delete" label={labels.delete} shortcut="Delete" onClick={editor.remove} />
    </div>
  );
}
