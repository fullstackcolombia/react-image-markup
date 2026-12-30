/** Color, size and fill. Controls that would change nothing for the current tool are disabled. */
import type { Editor } from '../hooks/useEditor';
import { WIDTH_LEVELS } from '../interaction/style';
import type { Labels } from '../labels';
import { IconButton } from './IconButton';

/** Names of the default palette; any other color is announced by its value. */
const COLOR_NAMES: Record<string, keyof Labels> = {
  '#e5484d': 'red',
  '#f76b15': 'orange',
  '#ffc53d': 'yellow',
  '#30a46c': 'green',
  '#0090ff': 'blue',
  '#8e4ec6': 'purple',
  '#111111': 'black',
  '#ffffff': 'white',
};

interface Props {
  editor: Editor;
  labels: Labels;
  disabled: boolean;
}

export function StyleControls({ editor, labels, disabled }: Props) {
  const { controls, kind, shown } = editor;
  const sizes =
    kind === 'text' || kind === 'step'
      ? [labels.small, labels.mediumSize, labels.large]
      : [labels.thin, labels.medium, labels.thick];
  return (
    <>
      <div className="rim-group" role="group" aria-label={labels.color}>
        {editor.colors.map((color) => {
          const key = COLOR_NAMES[color.toLowerCase()];
          const name = key ? labels[key] : `${labels.color} ${color}`;
          return (
            <button
              key={color}
              type="button"
              className="rim-button rim-swatch"
              aria-label={name}
              title={name}
              aria-pressed={shown.color === color}
              disabled={disabled || !controls.color}
              onClick={() => editor.setStyle({ color })}
            >
              <span style={{ background: color }} />
            </button>
          );
        })}
      </div>
      <div className="rim-group">
        {WIDTH_LEVELS.map((width, index) => (
          <button
            key={width}
            type="button"
            className="rim-button rim-width"
            aria-label={sizes[index]}
            title={sizes[index]}
            aria-pressed={shown.width === width}
            disabled={disabled || !controls.width}
            onClick={() => editor.setStyle({ width })}
          >
            <span data-level={index} />
          </button>
        ))}
        <IconButton
          icon="fill"
          label={labels.fill}
          pressed={shown.fill}
          disabled={disabled || !controls.fill}
          onClick={() => editor.setStyle({ fill: !shown.fill })}
        />
      </div>
    </>
  );
}
