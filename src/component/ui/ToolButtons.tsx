/** Tool picker, in the order given by `tools`; rotation travels with the crop tool (IM-10). */
import { Fragment } from 'react';
import type { Editor } from '../hooks/useEditor';
import { TOOL_KEYS } from '../interaction/shortcuts';
import type { Labels } from '../labels';
import { IconButton } from './IconButton';

interface Props {
  editor: Editor;
  labels: Labels;
  disabled: boolean;
}

export function ToolButtons({ editor, labels, disabled }: Props) {
  const hints = { redact: labels.redactHint, pixelate: labels.pixelateHint };
  return (
    <div className="rim-group">
      {editor.tools.map((tool) => (
        <Fragment key={tool}>
          <IconButton
            icon={tool}
            label={labels[tool]}
            shortcut={TOOL_KEYS[tool]}
            {...(tool === 'redact' || tool === 'pixelate' ? { hint: hints[tool] } : {})}
            pressed={editor.tool === tool}
            disabled={disabled}
            onClick={() => editor.setTool(tool)}
          />
          {tool === 'crop' && (
            <IconButton
              icon="rotate"
              label={labels.rotate}
              disabled={disabled}
              onClick={editor.rotate}
            />
          )}
        </Fragment>
      ))}
    </div>
  );
}
