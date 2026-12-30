/** Toolbar keyboard pattern (IM-12): one tab stop, arrows, Home and End move between buttons. */
import { type FocusEvent, type KeyboardEvent, useEffect, useRef } from 'react';

const enabled = (root: HTMLElement) => [
  ...root.querySelectorAll<HTMLButtonElement>('button:not(:disabled)'),
];

function setStop(root: HTMLElement, stop: Element | undefined) {
  for (const button of root.querySelectorAll('button')) button.tabIndex = button === stop ? 0 : -1;
}

export function useRovingFocus() {
  const ref = useRef<HTMLDivElement>(null);

  // Buttons appear and get disabled between renders, so the tab stop is checked after each one.
  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const buttons = enabled(root);
    setStop(root, buttons.find((button) => button.tabIndex === 0) ?? buttons[0]);
  });

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const buttons = enabled(event.currentTarget);
    const at = buttons.indexOf(event.target as HTMLButtonElement);
    const last = buttons.length - 1;
    const next = {
      ArrowRight: at === last ? 0 : at + 1,
      ArrowLeft: at <= 0 ? last : at - 1,
      Home: 0,
      End: last,
    }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    buttons[next]?.focus();
  }

  function onFocus(event: FocusEvent<HTMLDivElement>) {
    setStop(event.currentTarget, event.target);
  }

  return { ref, onKeyDown, onFocus };
}
