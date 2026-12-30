/** Top bar: tools, style, history and Save. One tab stop with arrow-key navigation (IM-12). */
import type { Editor } from '../hooks/useEditor';
import { useRovingFocus } from '../hooks/useRovingFocus';
import type { Labels } from '../labels';
import { Icon } from './icons';
import { IconButton } from './IconButton';
import { StyleControls } from './StyleControls';
import { ToolButtons } from './ToolButtons';

interface Props {
  editor: Editor;
  labels: Labels;
  disabled: boolean;
  canUndo: boolean;
  canRedo: boolean;
  /** Absent when there is no `onSave`. */
  save: { saving: boolean; run: () => void } | null;
  readOnly: boolean;
}

export function Toolbar({ editor, labels, disabled, canUndo, canRedo, save, readOnly }: Props) {
  const roving = useRovingFocus();
  if (readOnly && !save) return null;
  return (
    <div {...roving} className="rim-toolbar" role="toolbar" aria-label={labels.toolbar}>
      {!readOnly && (
        <div className="rim-controls">
          <ToolButtons editor={editor} labels={labels} disabled={disabled} />
          <StyleControls editor={editor} labels={labels} disabled={disabled} />
          <div className="rim-group">
            <IconButton
              icon="undo"
              label={labels.undo}
              shortcut="Ctrl+Z"
              disabled={disabled || !canUndo}
              onClick={editor.undo}
            />
            <IconButton
              icon="redo"
              label={labels.redo}
              shortcut="Ctrl+Shift+Z"
              disabled={disabled || !canRedo}
              onClick={editor.redo}
            />
            <IconButton
              icon="clear"
              label={labels.clear}
              disabled={disabled || editor.isEmpty}
              onClick={editor.clear}
            />
          </div>
        </div>
      )}
      {save && (
        <button
          type="button"
          className="rim-save"
          disabled={disabled || save.saving}
          onClick={save.run}
        >
          <Icon name="save" />
          {save.saving ? labels.saving : labels.save}
        </button>
      )}
    </div>
  );
}
