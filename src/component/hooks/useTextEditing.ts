/**
 * In-place text editing (IM-08). One writing session is one history step. The session is mirrored
 * in a ref so that closing it twice (key, then blur) applies it once.
 */
import { useRef, useState } from 'react';
import type { Point, Size, TextShape } from '../../core/types';
import { applyText, newTextShape } from '../interaction/write';
import type { Announce } from './useAnnouncer';
import type { DocumentHistory } from './useDocumentHistory';
import type { Editor } from './useEditor';

interface Session {
  src: string | Blob;
  shape: TextShape;
  isNew: boolean;
}

interface Options {
  src: string | Blob;
  history: DocumentHistory;
  editor: Editor;
  imageSize: Size;
  readOnly: boolean;
  announce: Announce;
}

export function useTextEditing(options: Options) {
  const { src, history, editor, imageSize, readOnly, announce } = options;
  const [session, setSession] = useState<Session | null>(null);
  const current = useRef<Session | null>(null);

  function set(next: Session | null) {
    current.current = next;
    setSession(next);
  }

  function close() {
    const open = current.current;
    if (open) set(null);
    return open?.src === src ? open : null;
  }

  return {
    /** The text being written, if any. */
    session: session && session.src === src && !readOnly ? session : null,
    edit(shape: TextShape) {
      editor.select(null);
      set({ src, shape, isNew: false });
    },
    create(at: Point) {
      editor.select(null);
      const shape = newTextShape(at, editor.style, history.getDocument().rotation, imageSize);
      set({ src, shape, isNew: true });
    },
    change(text: string) {
      const open = current.current;
      if (open) set({ ...open, shape: { ...open.shape, text } });
    },
    /** Saves the text; returns false when nothing was being written. */
    commit(): boolean {
      const open = close();
      if (!open) return false;
      const before = history.getDocument();
      const after = applyText(before, open.shape, open.isNew);
      if (after === before) return true;
      history.apply({ type: 'commit', value: after });
      const stored = after.shapes.some((shape) => shape.id === open.shape.id);
      if (stored) editor.select(open.shape.id);
      announce(!stored ? 'shapeDeleted' : open.isNew ? 'shapeAdded' : 'shapeUpdated');
      return true;
    },
    cancel() {
      close();
    },
  };
}

export type TextEditing = ReturnType<typeof useTextEditing>;
