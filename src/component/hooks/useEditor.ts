/** Tool, style and selection state, and the actions that edit the document (IM-07 to IM-10). */
import { useState } from 'react';
import { moveShape } from '../../core/move';
import type { MarkupDocument, Rotation, Size, ToolId } from '../../core/types';
import {
  bringToFront,
  clearShapes,
  duplicateShape,
  removeShape,
  replaceShape,
} from '../interaction/document-ops';
import {
  controlsFor,
  DEFAULT_COLORS,
  EDITOR_TOOLS,
  isFilled,
  OWN_COLORS,
  restyle,
  type StyleSettings,
  widthLevelOf,
} from '../interaction/style';
import type { Announce } from './useAnnouncer';
import type { DocumentHistory } from './useDocumentHistory';

interface Options {
  tools?: ToolId[] | undefined;
  defaultTool?: ToolId | undefined;
  colors?: string[] | undefined;
}

type OwnTool = keyof typeof OWN_COLORS;

const isOwnTool = (tool: ToolId): tool is OwnTool => tool in OWN_COLORS;

export function useEditor(
  history: DocumentHistory,
  imageSize: Size,
  options: Options,
  announce: Announce,
) {
  const tools = options.tools
    ? [...new Set(options.tools)].filter((tool) => EDITOR_TOOLS.includes(tool))
    : EDITOR_TOOLS;
  const colors = options.colors?.length ? options.colors : DEFAULT_COLORS;
  const [chosen, setChosen] = useState<{ tool: ToolId; previous: ToolId }>({
    tool: options.defaultTool ?? 'arrow',
    previous: 'select',
  });
  const usable = (wanted: ToolId) => tools.find((item) => item === wanted) ?? tools[0] ?? 'select';
  const tool = usable(chosen.tool);
  const [settings, setSettings] = useState<StyleSettings>({
    color: colors[0] as string,
    width: 'medium',
    fill: false,
  });
  const [ownColors, setOwnColors] = useState<Partial<Record<OwnTool, string>>>({});
  const colorFor = (kind: ToolId) => {
    if (!isOwnTool(kind)) return settings.color;
    const preset = OWN_COLORS[kind];
    const fallback = colors.includes(preset) ? preset : kind === 'redact' ? '#000000' : colors[0];
    return ownColors[kind] ?? (fallback as string);
  };
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = history.doc.shapes.find((shape) => shape.id === selectedId) ?? null;
  const kind: ToolId = selected?.type ?? tool;

  const style: StyleSettings = { ...settings, color: colorFor(tool) };
  /** What the controls show: the selected shape, else the settings for the next one. */
  const shown = {
    color: selected?.stroke ?? style.color,
    width: selected ? widthLevelOf(selected, imageSize) : style.width,
    fill: (selected && isFilled(selected)) ?? style.fill,
  };

  const commit = (value: MarkupDocument, message: Parameters<Announce>[0]) => {
    history.apply({ type: 'commit', value });
    announce(message);
  };

  function setTool(next: ToolId) {
    if (next === tool) return;
    setChosen({ tool: next, previous: tool === 'crop' ? chosen.previous : tool });
    if (next !== 'select') setSelectedId(null);
    if (next === 'crop') announce('cropStarted');
  }

  return {
    tools,
    colors,
    tool,
    style,
    shown,
    controls: controlsFor(kind),
    kind,
    selected,
    isEmpty: history.doc.shapes.length === 0,
    select: setSelectedId,
    setTool,
    /** Keyboard selection, in the order the shapes were added. */
    selectNext(step: 1 | -1) {
      const { shapes } = history.getDocument();
      const index = shapes.findIndex((shape) => shape.id === selectedId);
      const from = index < 0 && step < 0 ? 0 : index;
      const next = shapes[(from + step + shapes.length) % shapes.length];
      if (!next) return;
      setSelectedId(next.id);
      announce('shapeSelected');
    },
    /** Goes back to the tool in use before cropping. */
    leaveCrop() {
      const previous = usable(chosen.previous);
      setTool(previous === 'crop' ? 'select' : previous);
    },
    setStyle(patch: Partial<StyleSettings>) {
      const { color, ...rest } = patch;
      const own = isOwnTool(kind);
      setSettings((previous) => ({ ...previous, ...(own ? rest : patch) }));
      if (own && color) setOwnColors((previous) => ({ ...previous, [kind]: color }));
      if (!selected) return;
      const doc = replaceShape(history.getDocument(), restyle(selected, patch, imageSize));
      commit(doc, 'shapeUpdated');
    },
    remove() {
      if (!selected) return;
      commit(removeShape(history.getDocument(), selected.id), 'shapeDeleted');
      setSelectedId(null);
    },
    duplicate() {
      if (!selected) return;
      const offset = Math.max(imageSize.width, imageSize.height) / 50;
      const copy = duplicateShape(history.getDocument(), selected, offset);
      commit(copy.doc, 'shapeDuplicated');
      setSelectedId(copy.id);
    },
    bringToFront() {
      if (selected) commit(bringToFront(history.getDocument(), selected.id), 'broughtToFront');
    },
    nudge(dx: number, dy: number) {
      if (!selected) return;
      const doc = replaceShape(history.getDocument(), moveShape(selected, dx, dy));
      commit(doc, 'shapeMoved');
    },
    rotate() {
      const doc = history.getDocument();
      commit({ ...doc, rotation: ((doc.rotation + 90) % 360) as Rotation }, 'rotated');
    },
    clear() {
      commit(clearShapes(history.getDocument()), 'cleared');
      setSelectedId(null);
    },
    undo() {
      if (!history.canUndo) return;
      history.apply({ type: 'undo' });
      announce('undone');
    },
    redo() {
      if (!history.canRedo) return;
      history.apply({ type: 'redo' });
      announce('redone');
    },
  };
}

export type Editor = ReturnType<typeof useEditor>;
