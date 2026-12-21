import { LineElement, SLIDE_H, SLIDE_W, SlideElement } from "../types";

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

const rad = (deg: number) => (deg * Math.PI) / 180;

export const rotatePoint = (px: number, py: number, deg: number) => {
  const a = rad(deg);
  return { x: px * Math.cos(a) - py * Math.sin(a), y: px * Math.sin(a) + py * Math.cos(a) };
};

/** Axis-aligned box around an element, rotation included. */
export const aabb = (el: SlideElement, h = el.h): Box => {
  if (!el.rotation || el.type === "line") return { x: el.x, y: el.y, w: el.w, h };
  const cx = el.x + el.w / 2;
  const cy = el.y + h / 2;
  const corners = [
    [-el.w / 2, -h / 2],
    [el.w / 2, -h / 2],
    [el.w / 2, h / 2],
    [-el.w / 2, h / 2],
  ].map(([x, y]) => rotatePoint(x, y, el.rotation));
  const xs = corners.map((c) => c.x + cx);
  const ys = corners.map((c) => c.y + cy);
  const x = Math.min(...xs);
  const y = Math.min(...ys);
  return { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y };
};

export const union = (boxes: Box[]): Box => {
  const x = Math.min(...boxes.map((b) => b.x));
  const y = Math.min(...boxes.map((b) => b.y));
  return { x, y, w: Math.max(...boxes.map((b) => b.x + b.w)) - x, h: Math.max(...boxes.map((b) => b.y + b.h)) - y };
};

export const intersects = (a: Box, b: Box) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

export interface Guides {
  v: number[];
  h: number[];
}

/** Moves `box` by up to `threshold` so its edges or centre line up with the slide or other elements. */
export const snap = (box: Box, others: Box[], threshold: number): { dx: number; dy: number; guides: Guides } => {
  const xs = [0, SLIDE_W / 2, SLIDE_W, ...others.flatMap((o) => [o.x, o.x + o.w / 2, o.x + o.w])];
  const ys = [0, SLIDE_H / 2, SLIDE_H, ...others.flatMap((o) => [o.y, o.y + o.h / 2, o.y + o.h])];
  const mx = [box.x, box.x + box.w / 2, box.x + box.w];
  const my = [box.y, box.y + box.h / 2, box.y + box.h];
  let best = { d: threshold + 1, dx: 0, at: 0 };
  mx.forEach((m) => xs.forEach((c) => Math.abs(c - m) < Math.abs(best.d) && (best = { d: c - m, dx: c - m, at: c })));
  let bestY = { d: threshold + 1, dy: 0, at: 0 };
  my.forEach((m) => ys.forEach((c) => Math.abs(c - m) < Math.abs(bestY.d) && (bestY = { d: c - m, dy: c - m, at: c })));
  const sx = Math.abs(best.d) <= threshold;
  const sy = Math.abs(bestY.d) <= threshold;
  return { dx: sx ? best.dx : 0, dy: sy ? bestY.dy : 0, guides: { v: sx ? [best.at] : [], h: sy ? [bestY.at] : [] } };
};

export const lineBox = (l: Pick<LineElement, "x1" | "y1" | "x2" | "y2">) => ({
  x: Math.min(l.x1, l.x2),
  y: Math.min(l.y1, l.y2),
  w: Math.abs(l.x2 - l.x1),
  h: Math.abs(l.y2 - l.y1),
});

/** Moves an element by dx/dy (lines move both ends). */
export const moveEl = <T extends SlideElement>(el: T, dx: number, dy: number): T => {
  if (el.type === "line") {
    const l = el as LineElement;
    return { ...l, x: l.x + dx, y: l.y + dy, x1: l.x1 + dx, y1: l.y1 + dy, x2: l.x2 + dx, y2: l.y2 + dy } as T;
  }
  return { ...el, x: el.x + dx, y: el.y + dy };
};

export const round = (n: number) => Math.round(n * 10) / 10;
