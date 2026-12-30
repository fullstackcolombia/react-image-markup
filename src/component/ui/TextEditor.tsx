/**
 * The field laid exactly over the text being written (IM-08). It uses the font metrics in image
 * pixels and the same zoom and rotation as the canvas, so nothing shifts on confirm.
 */
import { useEffect, useRef } from 'react';
import { FONT_FAMILY, TEXT_WEIGHT } from '../../core/text';
import type { TextEditing } from '../hooks/useTextEditing';
import type { Viewport } from '../hooks/useViewport';
import { textFrame } from '../interaction/write';
import type { Labels } from '../labels';
import { measureText } from '../measure';

interface Props {
  text: TextEditing;
  viewport: Viewport;
  labels: Labels;
}

export function TextEditor({ text, viewport, labels }: Props) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const session = text.session;
  const id = session?.shape.id;

  useEffect(() => {
    const field = ref.current;
    if (!field) return;
    field.focus({ preventScroll: true });
    field.setSelectionRange(field.value.length, field.value.length);
  }, [id]);

  if (!session) return null;
  const { shape } = session;
  const { width, height, lineHeight, padding } = textFrame(shape, measureText);
  const { x, y } = viewport.toStage(shape);
  const turn = ((shape.angle ?? 0) + viewport.transform.rotation) % 360;

  return (
    <textarea
      ref={ref}
      className="rim-text"
      aria-label={labels.textInput}
      title={labels.textHint}
      value={shape.text}
      wrap="off"
      spellCheck={false}
      style={{
        width,
        height,
        padding,
        fontFamily: FONT_FAMILY,
        fontWeight: TEXT_WEIGHT,
        fontSize: shape.fontSize,
        lineHeight: `${lineHeight}px`,
        color: shape.stroke,
        background: shape.background ?? 'transparent',
        transform: `translate(${x}px, ${y}px) rotate(${turn}deg) scale(${viewport.placement.zoom})`,
        outlineWidth: 1 / viewport.placement.zoom,
      }}
      onChange={(event) => text.change(event.target.value)}
      onBlur={() => text.commit()}
      onKeyDown={(event) => {
        // Keys that belong to an input method composition are not commands.
        if (event.nativeEvent.isComposing || event.keyCode === 229) return;
        const confirm = event.key === 'Enter' && (event.ctrlKey || event.metaKey);
        if (!confirm && event.key !== 'Escape') return;
        event.preventDefault();
        event.stopPropagation();
        const stage =
          event.currentTarget.parentElement?.querySelector<HTMLElement>('[data-rim-stage]');
        if (confirm) text.commit();
        else text.cancel();
        stage?.focus({ preventScroll: true });
      }}
    />
  );
}
