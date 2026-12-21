/**
 * Free-form slides ("canvas" slides) for the lesson editor.
 *
 * A canvas slide rides in the lesson's `content` array like every other slide:
 * it is a `Slide` whose layout is "canvas", so drafts, recording and preview
 * need no backend change. Everything is positioned on a fixed 1600 x 900 grid
 * and rendered in container units, so it scales to any screen.
 */

export const SLIDE_W = 1600;
export const SLIDE_H = 900;

export type Fill =
  | { kind: "solid"; color: string }
  | { kind: "gradient"; from: string; to: string; angle: number }
  | { kind: "image"; url: string; overlay?: string; overlayOpacity?: number }
  | { kind: "none" };

export type TextAlign = "left" | "center" | "right" | "justify";
export type VAlign = "top" | "middle" | "bottom";
export type ListStyle = "none" | "bullet" | "number" | "check";

export interface TextStyle {
  fontFamily: string;
  /** In slide units (1/1600 of the width). */
  fontSize: number;
  color: string;
  /** 100–900. `bold` forces at least 700. */
  weight?: number;
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  strike?: boolean;
  uppercase?: boolean;
  align: TextAlign;
  valign: VAlign;
  lineHeight: number;
  letterSpacing?: number;
  list?: ListStyle;
  /** Bullet / number colour; defaults to the text colour. */
  listColor?: string;
  /** Inner spacing in slide units. */
  padding?: number;
}

export type Shadow = "none" | "soft" | "medium" | "strong";

export interface Border {
  color: string;
  width: number;
  style: "solid" | "dashed" | "dotted";
}

interface Base {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  rotation: number;
  opacity: number;
  locked?: boolean;
  groupId?: string;
  shadow?: Shadow;
  /** Set by templates so the lesson title can be filled in for the tutor. */
  placeholder?: "title" | "subtitle" | "author";
}

export interface TextElement extends Base {
  type: "text";
  html: string;
  style: TextStyle;
  fill?: Fill;
  border?: Border;
  radius?: number;
}

export type ShapeKind =
  | "rect"
  | "rounded"
  | "ellipse"
  | "triangle"
  | "diamond"
  | "pentagon"
  | "hexagon"
  | "star"
  | "arrowRight"
  | "arrowLeft"
  | "chevron"
  | "speech"
  | "plus";

export interface ShapeElement extends Base {
  type: "shape";
  shape: ShapeKind;
  fill: Fill;
  border?: Border;
  /** Corner radius for "rounded", in slide units. */
  radius?: number;
  html?: string;
  style?: TextStyle;
}

export interface ImageElement extends Base {
  type: "image";
  /** Empty = placeholder the tutor clicks to fill. */
  src: string;
  fit: "cover" | "contain";
  radius?: number;
  border?: Border;
  /** Crop focus for "cover", 0–100. */
  focusX?: number;
  focusY?: number;
  alt?: string;
}

export interface LineElement extends Base {
  type: "line";
  /** Endpoints in slide units; x/y/w/h hold their bounding box. */
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  color: string;
  width: number;
  dash: "solid" | "dashed" | "dotted";
  startArrow?: boolean;
  endArrow?: boolean;
}

export interface TableElement extends Base {
  type: "table";
  /** Cell HTML, row by row. */
  cells: string[][];
  /** Column widths as fractions that add up to 1. */
  colWidths: number[];
  style: TextStyle;
  headerRow: boolean;
  headerFill: string;
  headerColor: string;
  borderColor: string;
  bandFill?: string;
  cellFill?: string;
}

export type SlideElement = TextElement | ShapeElement | ImageElement | LineElement | TableElement;
export type ElementType = SlideElement["type"];

export interface CanvasSlide {
  id: string;
  layout: "canvas";
  /** First text on the slide, kept for lists and the old slide UI. */
  title: string;
  themeId: string;
  /** Which template layout made it, if any. */
  layoutId?: string;
  background: Fill;
  elements: SlideElement[];
  speakerNotes?: string;
}

export const isCanvasSlide = (item: unknown): item is CanvasSlide =>
  typeof item === "object" && item !== null && (item as any).layout === "canvas" && Array.isArray((item as any).elements);

let counter = 0;
export const newId = (prefix = "el") =>
  `${prefix}_${Date.now().toString(36)}${(counter++).toString(36)}${Math.random().toString(36).slice(2, 6)}`;
