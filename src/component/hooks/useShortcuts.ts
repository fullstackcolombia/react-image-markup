/**
 * Keyboard handling (IM-12). Bound to the component's root, so it only acts while focus is inside
 * that editor and several editors never collide.
 */
import type { KeyboardEvent } from 'react';
import { toolForKey } from '../interaction/shortcuts';
import type { Crop } from './useCrop';
import type { Editor } from './useEditor';
import type { TextEditing } from './useTextEditing';

const ARROWS: Record<string, [number, number]> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};

interface Options {
  editor: Editor;
  crop: Crop;
  text: TextEditing;
  readOnly: boolean;
  isDragging: () => boolean;
  /** Aborts the drag in progress. */
  cancel: () => void;
  /** Image pixels per screen pixel. */
  unit: number;
}

const isTyping = (target: HTMLElement) =>
  target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName);

export function useShortcuts(options: Options, setSpace: (held: boolean) => void) {
  const { editor, crop, text, readOnly, isDragging, cancel, unit } = options;

  function run(event: KeyboardEvent, target: HTMLElement): boolean {
    const command = event.ctrlKey || event.metaKey;
    const key = event.key.toLowerCase();
    const arrow = ARROWS[event.key];
    const step = unit * (event.shiftKey ? 10 : 1);
    // Enter must keep pressing whatever button has the focus.
    const onSurface = target.dataset.rimStage !== undefined || target.dataset.rimCrop !== undefined;

    // Editing the document in the middle of a drag would lose shapes when it ends.
    if (isDragging()) {
      const abort = key === 'escape' || (command && key === 'z');
      if (abort) cancel();
      return abort;
    }
    if (command) {
      if (key === 'z') (event.shiftKey ? editor.redo : editor.undo)();
      else if (key === 'y') editor.redo();
      else if (key === 'd') editor.duplicate();
      else return false;
      return true;
    }
    if (event.altKey) return false;
    if (key === 'escape') {
      if (crop.active) crop.cancel();
      else editor.select(null);
      return true;
    }
    if (arrow) {
      if (crop.active) crop.nudge(arrow[0] * step, arrow[1] * step);
      else if (editor.selected) editor.nudge(arrow[0] * step, arrow[1] * step);
      else return false;
      return true;
    }
    if (key === 'enter' && onSurface) {
      if (crop.active) crop.apply();
      else if (editor.selected?.type === 'text') text.edit(editor.selected);
      else return false;
      return true;
    }
    if (key === 'delete' || key === 'backspace') {
      editor.remove();
      return true;
    }
    if (key === 'j' || key === 'k') {
      editor.selectNext(key === 'j' ? 1 : -1);
      return true;
    }
    const tool = toolForKey(event.key, editor.tools);
    if (tool) editor.setTool(tool);
    return tool !== undefined;
  }

  function onKeyDown(event: KeyboardEvent) {
    const target = event.target as HTMLElement;
    // The toolbar handles its own arrow keys; fields keep every key.
    if (event.defaultPrevented || isTyping(target)) return;
    // Space pans from the stage only, so it still presses a focused button.
    if (event.key === ' ' && target.dataset.rimStage !== undefined) {
      event.preventDefault();
      setSpace(true);
      return;
    }
    if (!readOnly && run(event, target)) event.preventDefault();
  }

  function onKeyUp(event: KeyboardEvent) {
    if (event.key === ' ') setSpace(false);
  }

  /** A key released outside the component would otherwise leave panning on. */
  const onBlur = () => setSpace(false);

  return { onKeyDown, onKeyUp, onBlur };
}
