import type { MouseEvent } from 'react';

/**
 * A pressed button may disappear or become disabled (Delete, Undo), which drops the focus to the
 * page and silences the shortcuts. The focus then moves back to the stage.
 */
export function useFocusRescue() {
  return function onClick({ currentTarget, target }: MouseEvent<HTMLElement>) {
    const button = (target as Element).closest('button');
    if (!button) return;
    requestAnimationFrame(() => {
      const { activeElement, body } = document;
      const lost = button.disabled || !button.isConnected;
      if (lost && (activeElement === button || activeElement === body)) {
        currentTarget
          .querySelector<HTMLElement>('[data-rim-crop], [data-rim-stage]')
          ?.focus({ preventScroll: true });
      }
    });
  };
}
