/** Serializable document model (IM-02). All coordinates are pixels of the original image. */

export type ToolId =
  | 'select'
  | 'arrow'
  | 'line'
  | 'rect'
  | 'ellipse'
  | 'pen'
  | 'highlighter'
  | 'text'
  | 'step'
  | 'redact'
  | 'pixelate'
  | 'crop';

export interface ShapeBase {
  id: string;
  stroke: string;
  strokeWidth: number;
  opacity: number;
}

export type LineShape = ShapeBase & {
  type: 'arrow' | 'line';
  x1: number;
  y1: number;
  x2: number;
  y2: number;
};

export type BoxShape = ShapeBase & {
  type: 'rect' | 'ellipse';
  x: number;
  y: number;
  width: number;
  height: number;
  fill: string | null;
};

export type PathShape = ShapeBase & {
  type: 'pen' | 'highlighter';
  points: [number, number][];
};

export type TextShape = ShapeBase & {
  type: 'text';
  x: number;
  y: number;
  text: string;
  fontSize: number;
  background: string | null;
  /** Clockwise turn around `x`/`y`; keeps text upright when written over a rotated image. */
  angle?: Rotation;
};

export type StepShape = ShapeBase & {
  type: 'step';
  x: number;
  y: number;
  value: number;
  size: number;
};

export type CensorShape = ShapeBase & {
  type: 'redact' | 'pixelate';
  x: number;
  y: number;
  width: number;
  height: number;
};

export type Shape = LineShape | BoxShape | PathShape | TextShape | StepShape | CensorShape;

export type Rotation = 0 | 90 | 180 | 270;

export interface Point {
  x: number;
  y: number;
}

export interface Size {
  width: number;
  height: number;
}

export type Box = Point & Size;

export interface MarkupDocument {
  version: 1;
  shapes: Shape[];
  crop: Box | null;
  rotation: Rotation;
}

export interface ExportOptions {
  type?: 'image/png' | 'image/jpeg' | 'image/webp';
  quality?: number;
  maxWidth?: number;
}
