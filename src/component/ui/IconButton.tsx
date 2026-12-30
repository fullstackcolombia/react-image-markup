import { Icon, type IconName } from './icons';

interface Props {
  icon: IconName;
  /** Accessible name and tooltip. */
  label: string;
  /** Keyboard shortcut, shown in the tooltip. */
  shortcut?: string;
  /** Extra explanation for the tooltip. */
  hint?: string;
  pressed?: boolean;
  disabled?: boolean;
  onClick: () => void;
}

export function IconButton(props: Props) {
  const { icon, label, shortcut, hint, pressed, disabled, onClick } = props;
  const named = shortcut ? `${label} (${shortcut})` : label;
  return (
    <button
      type="button"
      className="rim-button"
      aria-label={label}
      aria-keyshortcuts={shortcut?.replace('Ctrl', 'Control')}
      title={hint ? `${named}: ${hint}` : named}
      aria-pressed={pressed}
      disabled={disabled}
      onClick={onClick}
    >
      <Icon name={icon} />
    </button>
  );
}
