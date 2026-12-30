/**
 * Crop mode (IM-10): the frame is only a draft until applied, which is one history step.
 * Cancelling, or picking another tool, discards it.
 */
import { useState } from 'react';
import type { Box, Size } from '../../core/types';
import { resolveCrop } from '../../core/view';
import { moveFrame } from '../interaction/crop';
import type { Announce } from './useAnnouncer';
import type { DocumentHistory } from './useDocumentHistory';
import type { Editor } from './useEditor';

interface Options {
  history: DocumentHistory;
  editor: Editor;
  imageSize: Size;
  readOnly: boolean;
  announce: Announce;
}

export function useCrop({ history, editor, imageSize, readOnly, announce }: Options) {
  const active = editor.tool === 'crop' && !readOnly;
  const [draft, setDraft] = useState<Box | null>(null);
  if (!active && draft) setDraft(null);
  const frame = draft ?? resolveCrop(history.doc.crop, imageSize);

  return {
    active,
    frame,
    setFrame: setDraft,
    nudge(dx: number, dy: number) {
      setDraft(moveFrame(frame, dx, dy, imageSize));
    },
    reset() {
      setDraft({ x: 0, y: 0, ...imageSize });
    },
    apply() {
      const full = frame.width >= imageSize.width && frame.height >= imageSize.height;
      const value = { ...history.getDocument(), crop: full ? null : frame };
      history.apply({ type: 'commit', value });
      editor.leaveCrop();
      announce('cropApplied');
    },
    cancel() {
      editor.leaveCrop();
      announce('cropCancelled');
    },
  };
}

export type Crop = ReturnType<typeof useCrop>;
