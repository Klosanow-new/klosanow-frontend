import { escapeHtml, linesToHtml } from "../html";
import { Theme } from "../templates";
import {
  ImageElement,
  LineElement,
  SLIDE_H,
  SLIDE_W,
  ShapeElement,
  ShapeKind,
  SlideElement,
  TableElement,
  TextElement,
  TextStyle,
  newId,
} from "../types";

export type TextPreset = "title" | "heading" | "body" | "list" | "caption";

const baseStyle = (t: Theme): TextStyle => ({
  fontFamily: t.body,
  fontSize: 32,
  color: t.text,
  align: "left",
  valign: "top",
  lineHeight: 1.4,
  weight: 400,
});

export const newText = (t: Theme, preset: TextPreset): TextElement => {
  const s = baseStyle(t);
  const make = (w: number, h: number, html: string, style: Partial<TextStyle>): TextElement => ({
    id: newId(),
    type: "text",
    x: (SLIDE_W - w) / 2,
    y: (SLIDE_H - h) / 2,
    w,
    h,
    rotation: 0,
    opacity: 1,
    html,
    style: { ...s, ...style },
  });
  switch (preset) {
    case "title":
      return make(1100, 100, "Add a title", { fontFamily: t.heading, fontSize: 72, weight: t.headingWeight, lineHeight: 1.1, uppercase: t.headingUpper });
    case "heading":
      return make(900, 70, "Add a heading", { fontFamily: t.heading, fontSize: 46, weight: 700, lineHeight: 1.15 });
    case "list":
      return make(900, 180, linesToHtml(["First point", "Second point", "Third point"]), { list: "bullet", listColor: t.accent });
    case "caption":
      return make(600, 40, "Add a caption", { fontSize: 22, color: t.muted });
    default:
      return make(900, 60, "Add some text", {});
  }
};

export const textStyleFor = (t: Theme, color: string): TextStyle => ({
  ...baseStyle(t),
  color,
  align: "center",
  valign: "middle",
  weight: 600,
  padding: 16,
});

export const newShape = (t: Theme, shape: ShapeKind): ShapeElement => {
  const square = ["ellipse", "star", "pentagon", "hexagon", "diamond", "plus", "triangle"].includes(shape);
  const w = square ? 280 : 420;
  const h = square ? 280 : shape === "arrowRight" || shape === "arrowLeft" || shape === "chevron" ? 180 : 240;
  return {
    id: newId(),
    type: "shape",
    shape,
    x: (SLIDE_W - w) / 2,
    y: (SLIDE_H - h) / 2,
    w,
    h,
    rotation: 0,
    opacity: 1,
    radius: shape === "rounded" ? 32 : undefined,
    fill: { kind: "solid", color: t.accent },
    style: textStyleFor(t, t.onAccent),
    html: "",
  };
};

export const newImage = (src: string, naturalW: number, naturalH: number): ImageElement => {
  const ratio = naturalW && naturalH ? naturalW / naturalH : 4 / 3;
  let w = 720;
  let h = w / ratio;
  if (h > 620) {
    h = 620;
    w = h * ratio;
  }
  return { id: newId(), type: "image", src, x: (SLIDE_W - w) / 2, y: (SLIDE_H - h) / 2, w, h, rotation: 0, opacity: 1, fit: "cover" };
};

export const newLine = (t: Theme, arrow: boolean, dashed = false): LineElement => {
  const x1 = 500;
  const x2 = 1100;
  const y = SLIDE_H / 2;
  return {
    id: newId(),
    type: "line",
    x: x1,
    y,
    w: x2 - x1,
    h: 0,
    x1,
    y1: y,
    x2,
    y2: y,
    rotation: 0,
    opacity: 1,
    color: t.text,
    width: 5,
    dash: dashed ? "dashed" : "solid",
    endArrow: arrow,
  };
};

export const newTable = (t: Theme, rows: number, cols: number): TableElement => {
  const w = Math.min(1300, 260 * cols);
  const h = 70 * rows;
  return {
    id: newId(),
    type: "table",
    x: (SLIDE_W - w) / 2,
    y: (SLIDE_H - h) / 2,
    w,
    h,
    rotation: 0,
    opacity: 1,
    cells: Array.from({ length: rows }, (_, r) => Array.from({ length: cols }, (_, c) => (r === 0 ? escapeHtml(`Heading ${c + 1}`) : ""))),
    colWidths: Array.from({ length: cols }, () => 1 / cols),
    style: { ...baseStyle(t), fontSize: 26, lineHeight: 1.35 },
    headerRow: true,
    headerFill: t.accent,
    headerColor: t.onAccent,
    borderColor: "rgba(100, 116, 139, 0.3)",
    bandFill: t.surface,
    // Cells sit on the slide colour so text stays readable on bright backgrounds.
    cellFill: t.bg.kind === "solid" ? t.bg.color : "#FFFFFF",
  };
};

/** Copies elements with new ids; groups are copied as new groups. */
export const cloneElements = (els: SlideElement[], offset: number): SlideElement[] => {
  const groups = new Map<string, string>();
  return els.map((e) => {
    const groupId = e.groupId ? groups.get(e.groupId) ?? groups.set(e.groupId, newId("grp")).get(e.groupId) : undefined;
    const moved = { ...e, id: newId(), groupId, x: e.x + offset, y: e.y + offset } as SlideElement;
    if (moved.type === "line") {
      moved.x1 += offset;
      moved.y1 += offset;
      moved.x2 += offset;
      moved.y2 += offset;
    }
    delete (moved as any).placeholder;
    return moved;
  });
};

export const hasText = (el: SlideElement): el is TextElement | ShapeElement | TableElement =>
  el.type === "text" || el.type === "table" || (el.type === "shape" && !!el.style);
