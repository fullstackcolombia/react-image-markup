/** Single-key tool shortcuts (IM-12), also shown in the tooltips. */
import type { ToolId } from '../../core/types';

export const TOOL_KEYS: Record<ToolId, string> = {
  select: 'V',
  arrow: 'A',
  line: 'L',
  rect: 'R',
  ellipse: 'O',
  pen: 'P',
  highlighter: 'H',
  text: 'T',
  step: 'N',
  redact: 'B',
  pixelate: 'X',
  crop: 'C',
};

export const toolForKey = (key: string, tools: readonly ToolId[]): ToolId | undefined =>
  tools.find((tool) => TOOL_KEYS[tool].toLowerCase() === key.toLowerCase());
