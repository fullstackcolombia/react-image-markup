/** Pointer Events on the stage: draw, move, resize, write, pan and pinch (IM-05 to IM-08). */
import {
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
  useCallback,
  useRef,
  useState,
} from 'react';
import { shapeBounds } from '../../core/bounds';
import { boxesTouch, isInBox } from '../../core/geometry';
import { findShapeAt } from '../../core/hit-test';
import type { Point } from '../../core/types';
import { isEmptyShape } from '../interaction/draw';
import { addShape, replaceShape } from '../interaction/document-ops';
import { type Gesture, startGesture, updateGesture } from '../interaction/gesture';
import { type Placement, zoomAt } from '../interaction/zoom';
import { measureText } from '../measure';
import type { Announce } from './useAnnouncer';
import type { DocumentHistory } from './useDocumentHistory';
import type { Editor } from './useEditor';
import type { TextEditing } from './useTextEditing';
import type { Viewport } from './useViewport';

type Active =
  | { kind: 'shape'; pointerId: number; gesture: Gesture; down: Point; moved: boolean }
  | { kind: 'pan'; pointerId: number; from: Point; placement: Placement }
  | { kind: 'pinch'; distance: number; middle: Point; placement: Placement };

/** Screen pixels under which a drag counts as a click. */
const CLICK_SLOP = 3;

interface Options {
  history: DocumentHistory;
  editor: Editor;
  viewport: Viewport;
  readOnly: boolean;
  panKey: boolean;
  text: TextEditing;
  announce: Announce;
}

function toLocal(element: Element, { clientX, clientY }: { clientX: number; clientY: number }) {
  const bounds = element.getBoundingClientRect();
  return { x: clientX - bounds.left, y: clientY - bounds.top };
}

const spread = ([a, b]: Point[]) => ({
  distance: Math.hypot(a!.x - b!.x, a!.y - b!.y) || 1,
  middle: { x: (a!.x + b!.x) / 2, y: (a!.y + b!.y) / 2 },
});

export function usePointerGestures(options: Options) {
  const { history, editor, viewport, readOnly, panKey, text, announce } = options;
  const active = useRef<Active | null>(null);
  const pointers = useRef(new Map<number, Point>());
  const [panning, setPanning] = useState(false);

  const cancel = useCallback(() => {
    if (!active.current) return;
    active.current = null;
    setPanning(false);
    history.apply({ type: 'cancel' });
  }, [history]);
  const isDragging = useCallback(() => active.current !== null, []);

  function onPointerDown(event: ReactPointerEvent<HTMLElement>) {
    const element = event.currentTarget;
    const at = toLocal(element, event);
    pointers.current.set(event.pointerId, at);
    element.setPointerCapture?.(event.pointerId);
    // A click outside the text field only confirms what was written.
    const wrote = text.commit();
    element.focus({ preventScroll: true });
    const { placement } = viewport;

    if (pointers.current.size === 2) {
      cancel();
      active.current = { kind: 'pinch', ...spread([...pointers.current.values()]), placement };
      return;
    }
    if (pointers.current.size > 2 || event.button > 1 || wrote) return;
    if (panKey || readOnly || event.button === 1) {
      active.current = { kind: 'pan', pointerId: event.pointerId, from: at, placement };
      setPanning(true);
      return;
    }
    const gesture = startGesture(viewport.toImage(at), {
      doc: history.getDocument(),
      tool: editor.tool,
      style: editor.style,
      selected: editor.selected,
      zoom: placement.zoom,
      imageSize: viewport.imageSize,
      measure: measureText,
    });
    const grabbed = gesture?.kind === 'move' || gesture?.kind === 'resize';
    editor.select(grabbed ? gesture.original.id : null);
    if (!gesture) return;
    active.current = {
      kind: 'shape',
      pointerId: event.pointerId,
      gesture,
      down: at,
      moved: false,
    };
    if (gesture.kind === 'draw') preview(gesture);
  }

  function preview(gesture: Gesture) {
    if (gesture.kind === 'write') return;
    const doc = history.getDocument();
    const value = (gesture.kind === 'draw' ? addShape : replaceShape)(doc, gesture.shape);
    history.apply({ type: 'preview', value });
  }

  function onPointerMove(event: ReactPointerEvent<HTMLElement>) {
    if (!pointers.current.has(event.pointerId)) return;
    const element = event.currentTarget;
    const at = toLocal(element, event);
    pointers.current.set(event.pointerId, at);
    const current = active.current;
    if (!current) return;

    if (current.kind === 'pinch') {
      if (pointers.current.size < 2) return;
      const now = spread([...pointers.current.values()]);
      const moved = {
        zoom: current.placement.zoom,
        x: current.placement.x + now.middle.x - current.middle.x,
        y: current.placement.y + now.middle.y - current.middle.y,
      };
      const factor = now.distance / current.distance;
      viewport.setPlacement(zoomAt(moved, now.middle, factor, viewport.stage, viewport.transform));
      return;
    }
    if (current.pointerId !== event.pointerId) return;
    if (current.kind === 'pan') {
      viewport.setPlacement({
        zoom: current.placement.zoom,
        x: current.placement.x + at.x - current.from.x,
        y: current.placement.y + at.y - current.from.y,
      });
      return;
    }
    const moved =
      current.moved || Math.hypot(at.x - current.down.x, at.y - current.down.y) > CLICK_SLOP;
    // A jittery click must not nudge the shape it lands on.
    if (!moved && current.gesture.kind !== 'draw') return;
    const coalesced = event.nativeEvent.getCoalescedEvents?.() ?? [];
    const events = coalesced.length ? coalesced : [event.nativeEvent];
    const points = events.map((item) => viewport.toImage(toLocal(element, item)));
    const gesture = updateGesture(current.gesture, points, event.shiftKey, measureText);
    active.current = { ...current, gesture, moved };
    preview(gesture);
  }

  function onPointerUp(event: ReactPointerEvent<HTMLElement>) {
    pointers.current.delete(event.pointerId);
    const current = active.current;
    if (!current || (current.kind !== 'pinch' && current.pointerId !== event.pointerId)) return;
    active.current = null;
    setPanning(false);
    if (current.kind !== 'shape') return;

    const { gesture, moved } = current;
    if (gesture.kind === 'write') {
      if (!moved && isInBox(gesture.start, viewport.transform.crop)) text.create(gesture.start);
      return;
    }
    if (gesture.kind !== 'draw' && !moved) {
      history.apply({ type: 'cancel' });
      const clicked = gesture.kind === 'move' && editor.tool === 'text';
      if (clicked && gesture.original.type === 'text') text.edit(gesture.original);
      return;
    }
    const minSize = CLICK_SLOP / viewport.placement.zoom;
    // A shape entirely outside the image would be saved but never seen.
    const lost =
      gesture.kind === 'draw' &&
      (isEmptyShape(gesture.shape, minSize) ||
        !boxesTouch(shapeBounds(gesture.shape, measureText), viewport.transform.crop));
    if (lost) {
      history.apply({ type: 'cancel' });
      return;
    }
    history.apply({ type: 'commit' });
    announce(gesture.kind === 'draw' ? 'shapeAdded' : 'shapeUpdated');
    // Strokes and markers stay unselected so the next one is never mistaken for a resize.
    const repeated = ['pen', 'highlighter', 'step'].includes(gesture.shape.type);
    if (gesture.kind === 'draw' && !repeated) editor.select(gesture.shape.id);
  }

  function onDoubleClick(event: ReactMouseEvent<HTMLElement>) {
    if (readOnly || (editor.tool !== 'select' && editor.tool !== 'text')) return;
    const at = viewport.toImage(toLocal(event.currentTarget, event));
    const { shapes } = history.getDocument();
    const hit = findShapeAt(shapes, at, 8 / viewport.placement.zoom, measureText);
    if (hit?.type === 'text') text.edit(hit);
  }

  function onPointerCancel(event: ReactPointerEvent<HTMLElement>) {
    pointers.current.delete(event.pointerId);
    cancel();
  }

  return {
    panning,
    isDragging,
    cancel,
    handlers: { onPointerDown, onPointerMove, onPointerUp, onPointerCancel, onDoubleClick },
  };
}
