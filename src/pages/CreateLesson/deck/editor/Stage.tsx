import React from "react";
import { Box } from "@chakra-ui/react";
import ElementView from "../render/ElementView";
import { fillCss } from "../render/units";
import { CanvasSlide, LineElement, SlideElement, TableElement } from "../types";
import { Box as Rect, Guides, aabb, intersects, lineBox, moveEl, rotatePoint, round, snap, union } from "./geometry";

export type UpdateFn = (fn: (els: SlideElement[]) => SlideElement[], opts?: { transient?: boolean; merge?: string }) => void;

interface Props {
  slide: CanvasSlide;
  scale: number;
  selected: string[];
  onSelect: (ids: string[]) => void;
  editingId: string | null;
  onEdit: (id: string | null) => void;
  update: UpdateFn;
  commit: () => void;
  onImagePick: (elId: string) => void;
  onTableCell: (cell: { r: number; c: number } | null) => void;
  /** Heights of auto-growing text, reported for the format panel. */
  onMeasure?: (heights: Record<string, number>) => void;
}

type Op =
  | { kind: "move"; sx: number; sy: number; orig: Map<string, SlideElement>; moved: boolean }
  | { kind: "resize"; id: string; hx: number; hy: number; sx: number; sy: number; orig: SlideElement; h0: number }
  | { kind: "rotate"; id: string; cx: number; cy: number }
  | { kind: "line"; id: string; end: 1 | 2 }
  | { kind: "marquee"; sx: number; sy: number; additive: string[] };

const HANDLES: { hx: number; hy: number; cursor: string }[] = [
  { hx: -1, hy: -1, cursor: "nwse-resize" },
  { hx: 0, hy: -1, cursor: "ns-resize" },
  { hx: 1, hy: -1, cursor: "nesw-resize" },
  { hx: 1, hy: 0, cursor: "ew-resize" },
  { hx: 1, hy: 1, cursor: "nwse-resize" },
  { hx: 0, hy: 1, cursor: "ns-resize" },
  { hx: -1, hy: 1, cursor: "nesw-resize" },
  { hx: -1, hy: 0, cursor: "ew-resize" },
];

const BRAND = "#7B58F4";
const GUIDE = "#EC4899";

const Stage = ({ slide, scale, selected, onSelect, editingId, onEdit, update, commit, onImagePick, onTableCell, onMeasure }: Props) => {
  const slideRef = React.useRef<HTMLDivElement>(null);
  const op = React.useRef<Op | null>(null);
  const [guides, setGuides] = React.useState<Guides>({ v: [], h: [] });
  const [marquee, setMarquee] = React.useState<Rect | null>(null);
  const [measured, setMeasured] = React.useState<Record<string, number>>({});
  const [hover, setHover] = React.useState<string | null>(null);

  const els = slide.elements;
  const byId = React.useMemo(() => new Map(els.map((e) => [e.id, e])), [els]);
  const effH = React.useCallback((e: SlideElement) => Math.max(e.h, measured[e.id] ?? 0), [measured]);

  // Auto-height text and tables: read the rendered height so handles hug the content.
  React.useLayoutEffect(() => {
    const root = slideRef.current;
    if (!root) return;
    const next: Record<string, number> = {};
    els.forEach((e) => {
      if (e.type !== "text" && e.type !== "table") return;
      const node = root.querySelector<HTMLElement>(`[data-el-id="${e.id}"]`);
      if (node) next[e.id] = round(node.offsetHeight / scale);
    });
    const changed = Object.keys(next).length !== Object.keys(measured).length || Object.entries(next).some(([k, v]) => Math.abs((measured[k] ?? 0) - v) > 0.5);
    if (changed) {
      setMeasured(next);
      onMeasure?.(next);
    }
  });

  const toUnits = (e: { clientX: number; clientY: number }) => {
    const r = slideRef.current!.getBoundingClientRect();
    return { x: (e.clientX - r.left) / scale, y: (e.clientY - r.top) / scale };
  };

  const selectWithGroup = (id: string) => {
    const el = byId.get(id);
    if (!el?.groupId) return [id];
    return els.filter((e) => e.groupId === el.groupId).map((e) => e.id);
  };

  const start = (next: Op, e: React.PointerEvent) => {
    op.current = next;
    const move = (ev: PointerEvent) => onMove(ev);
    const up = (ev: PointerEvent) => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      onUp(ev);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    e.preventDefault();
  };

  const onMove = (ev: PointerEvent) => {
    const o = op.current;
    if (!o) return;
    const p = toUnits(ev);
    if (o.kind === "move") {
      let dx = p.x - o.sx;
      let dy = p.y - o.sy;
      if (!o.moved && Math.hypot(dx, dy) * scale < 3) return;
      o.moved = true;
      if (ev.shiftKey) {
        if (Math.abs(dx) > Math.abs(dy)) dy = 0;
        else dx = 0;
      }
      const moving = Array.from(o.orig.values());
      if (!ev.altKey) {
        const box = union(moving.map((m) => aabb(m, effH(m)))) ;
        const others = els.filter((x) => !o.orig.has(x.id)).map((x) => aabb(x, effH(x)));
        const s = snap({ ...box, x: box.x + dx, y: box.y + dy }, others, 7 / scale);
        dx += s.dx;
        dy += s.dy;
        setGuides(s.guides);
      } else setGuides({ v: [], h: [] });
      update((list) => list.map((x) => (o.orig.has(x.id) ? moveEl(o.orig.get(x.id)!, round(dx), round(dy)) : x)), { transient: true });
    } else if (o.kind === "resize") {
      const el = o.orig;
      const local = rotatePoint(p.x - o.sx, p.y - o.sy, -el.rotation);
      const w0 = el.w;
      const h0 = o.h0;
      let w = Math.max(20, w0 + o.hx * local.x);
      let h = Math.max(20, h0 + o.hy * local.y);
      const corner = o.hx !== 0 && o.hy !== 0;
      const ratioLock = corner && (ev.shiftKey || el.type === "image" || el.type === "text");
      let fontScale = 1;
      if (ratioLock) {
        const s = Math.max(w / w0, h / h0);
        w = Math.max(20, w0 * s);
        h = Math.max(20, h0 * s);
        if (el.type === "text") fontScale = s;
      }
      const shift = rotatePoint((o.hx * (w - w0)) / 2, (o.hy * (h - h0)) / 2, el.rotation);
      const cx = el.x + w0 / 2 + shift.x;
      const cy = el.y + h0 / 2 + shift.y;
      update(
        (list) =>
          list.map((x) => {
            if (x.id !== el.id) return x;
            const next = { ...el, x: round(cx - w / 2), y: round(cy - h / 2), w: round(w), h: round(h) } as SlideElement;
            if (next.type === "text" && el.type === "text") {
              if (fontScale !== 1) next.style = { ...el.style, fontSize: Math.max(8, round(el.style.fontSize * fontScale)) };
              // Side handles on text only change the width; height follows the words.
              if (o.hy === 0) next.h = el.h;
            }
            return next;
          }),
        { transient: true },
      );
    } else if (o.kind === "rotate") {
      let deg = (Math.atan2(p.y - o.cy, p.x - o.cx) * 180) / Math.PI + 90;
      if (ev.shiftKey) deg = Math.round(deg / 15) * 15;
      else {
        const nearest = Math.round(deg / 90) * 90;
        if (Math.abs(deg - nearest) < 4) deg = nearest;
      }
      deg = ((Math.round(deg) % 360) + 360) % 360;
      update((list) => list.map((x) => (x.id === o.id ? { ...x, rotation: deg > 180 ? deg - 360 : deg } : x)), { transient: true });
    } else if (o.kind === "line") {
      update(
        (list) =>
          list.map((x) => {
            if (x.id !== o.id || x.type !== "line") return x;
            const l = x as LineElement;
            const ax = o.end === 1 ? l.x2 : l.x1;
            const ay = o.end === 1 ? l.y2 : l.y1;
            let px = p.x;
            let py = p.y;
            if (ev.shiftKey) {
              const ang = Math.round(Math.atan2(py - ay, px - ax) / (Math.PI / 4)) * (Math.PI / 4);
              const len = Math.hypot(px - ax, py - ay);
              px = ax + Math.cos(ang) * len;
              py = ay + Math.sin(ang) * len;
            }
            const next = o.end === 1 ? { ...l, x1: round(px), y1: round(py) } : { ...l, x2: round(px), y2: round(py) };
            return { ...next, ...lineBox(next) };
          }),
        { transient: true },
      );
    } else if (o.kind === "marquee") {
      setMarquee({ x: Math.min(o.sx, p.x), y: Math.min(o.sy, p.y), w: Math.abs(p.x - o.sx), h: Math.abs(p.y - o.sy) });
    }
  };

  const onUp = (_ev: PointerEvent) => {
    const o = op.current;
    op.current = null;
    setGuides({ v: [], h: [] });
    if (!o) return;
    if (o.kind === "marquee") {
      setMarquee((m) => {
        if (m && (m.w > 3 || m.h > 3)) {
          const hit = els.filter((x) => intersects(aabb(x, effH(x)), m)).map((x) => x.id);
          const withGroups = Array.from(new Set(hit.flatMap((id) => selectWithGroup(id))));
          onSelect(Array.from(new Set([...o.additive, ...withGroups])));
        }
        return null;
      });
      return;
    }
    if (o.kind === "move" && !o.moved) return;
    commit();
  };

  const elementAt = (target: EventTarget | null) => {
    const node = (target as HTMLElement | null)?.closest?.("[data-el-id]") as HTMLElement | null;
    return node ? node.dataset.elId ?? null : null;
  };

  const onPointerDown = (e: React.PointerEvent) => {
    if (e.button !== 0) return;
    const id = elementAt(e.target);
    if (editingId && id !== editingId) onEdit(null);
    const p = toUnits(e);
    if (!id) {
      if (!e.shiftKey) onSelect([]);
      onTableCell(null);
      start({ kind: "marquee", sx: p.x, sy: p.y, additive: e.shiftKey ? selected : [] }, e);
      return;
    }
    if (id === editingId) return;
    const ids = selectWithGroup(id);
    let next = selected;
    if (e.shiftKey) {
      next = selected.includes(id) ? selected.filter((s) => !ids.includes(s)) : [...selected, ...ids];
      onSelect(next);
      return;
    }
    if (!selected.includes(id)) {
      next = ids;
      onSelect(ids);
    }
    const orig = new Map(next.map((s) => byId.get(s)).filter((x): x is SlideElement => !!x && !x.locked).map((x) => [x.id, x]));
    if (orig.size) start({ kind: "move", sx: p.x, sy: p.y, orig, moved: false }, e);
  };

  const focusCell = React.useRef<{ r: number; c: number } | null>(null);
  const onDoubleClick = (e: React.MouseEvent) => {
    const id = elementAt(e.target);
    if (!id) return;
    const el = byId.get(id);
    if (!el || el.locked) return;
    if (el.type === "image") onImagePick(id);
    else if (el.type === "text" || el.type === "table" || (el.type === "shape" && el.style)) {
      const td = (e.target as HTMLElement).closest?.("td[data-r]") as HTMLElement | null;
      focusCell.current = td ? { r: Number(td.dataset.r), c: Number(td.dataset.c) } : null;
      if (focusCell.current) onTableCell(focusCell.current);
      onSelect([id]);
      onEdit(id);
    }
  };

  const textInput = (id: string) => (html: string) =>
    update((list) => list.map((x) => (x.id === id ? ({ ...x, html } as SlideElement) : x)), { merge: `text-${id}` });

  const cellInput = (id: string) => (r: number, c: number, html: string) =>
    update(
      (list) =>
        list.map((x) => {
          if (x.id !== id || x.type !== "table") return x;
          const t = x as TableElement;
          return { ...t, cells: t.cells.map((row, ri) => (ri === r ? row.map((cell, ci) => (ci === c ? html : cell)) : row)) };
        }),
      { merge: `cell-${id}-${r}-${c}` },
    );

  const W = 1600 * scale;
  const H = 900 * scale;
  const single = selected.length === 1 ? byId.get(selected[0]) : undefined;
  const selEls = selected.map((s) => byId.get(s)).filter((x): x is SlideElement => !!x);
  const isPlaceholder = (el: SlideElement) =>
    "html" in el && /^(<div>)?(Your lesson title|What students will learn in this lesson|Presented by Your name|Add a title|Add a heading|Add some text|Add a caption)(<\/div>)?$/.test((el as any).html ?? "");

  return (
    <Box position="relative" w={`${W}px`} h={`${H}px`} flexShrink={0} boxShadow="0 10px 40px rgba(15,23,42,0.18), 0 0 0 1px rgba(15,23,42,0.06)" borderRadius="4px" bg="white">
      <div
        ref={slideRef}
        className="dk-slide"
        style={{ background: fillCss(slide.background), width: W, cursor: "default", touchAction: "none" }}
        onPointerDown={onPointerDown}
        onDoubleClick={onDoubleClick}
        onPointerMove={(e) => setHover(elementAt(e.target))}
        onPointerLeave={() => setHover(null)}
      >
        {els.map((el) => {
          const editing = el.id === editingId;
          return (
            <ElementView
              key={el.id}
              el={el}
              editor
              editing={editing}
              selectAllOnEdit={editing && isPlaceholder(el)}
              onTextInput={editing ? textInput(el.id) : undefined}
              onCellInput={editing && el.type === "table" ? cellInput(el.id) : undefined}
              onCellFocus={editing ? (r, c) => onTableCell({ r, c }) : undefined}
              focusCell={editing ? focusCell.current : undefined}
            />
          );
        })}
      </div>

      {/* Selection overlay: drawn in pixels above the slide. */}
      <Box position="absolute" inset="0" pointerEvents="none" overflow="visible">
        {hover && !selected.includes(hover) && byId.get(hover) && (() => {
          const el = byId.get(hover)!;
          const h = effH(el);
          return (
            <Box
              position="absolute"
              left={`${el.x * scale}px`}
              top={`${el.y * scale}px`}
              w={`${Math.max(el.w, 1) * scale}px`}
              h={`${Math.max(h, 1) * scale}px`}
              transform={el.rotation ? `rotate(${el.rotation}deg)` : undefined}
              border={`1px solid ${BRAND}`}
              opacity={0.6}
            />
          );
        })()}

        {selEls.map((el) => {
          if (el.type === "line") return null;
          const h = effH(el);
          return (
            <Box
              key={el.id}
              position="absolute"
              left={`${el.x * scale}px`}
              top={`${el.y * scale}px`}
              w={`${el.w * scale}px`}
              h={`${h * scale}px`}
              transform={el.rotation ? `rotate(${el.rotation}deg)` : undefined}
              outline={`${el.id === editingId ? 2 : 1.5}px ${el.locked ? "dashed" : "solid"} ${el.locked ? "#94A3B8" : BRAND}`}
              outlineOffset="1px"
            >
              {single && single.id === el.id && !el.locked && el.id !== editingId && (
                <>
                  {HANDLES.map((hd) => (
                    <Box
                      key={`${hd.hx}${hd.hy}`}
                      position="absolute"
                      left={`${((hd.hx + 1) / 2) * 100}%`}
                      top={`${((hd.hy + 1) / 2) * 100}%`}
                      transform="translate(-50%, -50%)"
                      w={hd.hx && hd.hy ? "12px" : hd.hx ? "8px" : "20px"}
                      h={hd.hx && hd.hy ? "12px" : hd.hy ? "8px" : "20px"}
                      bg="white"
                      border={`1.5px solid ${BRAND}`}
                      borderRadius={hd.hx && hd.hy ? "50%" : "4px"}
                      boxShadow="0 1px 3px rgba(0,0,0,0.25)"
                      pointerEvents="auto"
                      cursor={hd.cursor}
                      onPointerDown={(e: React.PointerEvent) => {
                        e.stopPropagation();
                        const p = toUnits(e);
                        start({ kind: "resize", id: el.id, hx: hd.hx, hy: hd.hy, sx: p.x, sy: p.y, orig: el, h0: h }, e);
                      }}
                    />
                  ))}
                  <Box position="absolute" left="50%" top="-34px" w="1px" h="22px" bg={BRAND} />
                  <Box
                    position="absolute"
                    left="calc(50% - 8px)"
                    top="-44px"
                    w="16px"
                    h="16px"
                    bg="white"
                    border={`1.5px solid ${BRAND}`}
                    borderRadius="50%"
                    pointerEvents="auto"
                    cursor="grab"
                    title="Rotate (hold Shift to snap)"
                    onPointerDown={(e: React.PointerEvent) => {
                      e.stopPropagation();
                      start({ kind: "rotate", id: el.id, cx: el.x + el.w / 2, cy: el.y + h / 2 }, e);
                    }}
                  />
                </>
              )}
            </Box>
          );
        })}

        {selEls
          .filter((el): el is LineElement => el.type === "line")
          .map((l) => (
            <React.Fragment key={l.id}>
              <svg style={{ position: "absolute", inset: 0, overflow: "visible", pointerEvents: "none" }} width={W} height={H}>
                <line x1={l.x1 * scale} y1={l.y1 * scale} x2={l.x2 * scale} y2={l.y2 * scale} stroke={BRAND} strokeWidth={1} strokeDasharray="4 3" />
              </svg>
              {!l.locked &&
                ([1, 2] as const).map((end) => (
                  <Box
                    key={end}
                    position="absolute"
                    left={`${(end === 1 ? l.x1 : l.x2) * scale - 7}px`}
                    top={`${(end === 1 ? l.y1 : l.y2) * scale - 7}px`}
                    w="14px"
                    h="14px"
                    bg="white"
                    border={`2px solid ${BRAND}`}
                    borderRadius="50%"
                    pointerEvents="auto"
                    cursor="crosshair"
                    onPointerDown={(e: React.PointerEvent) => {
                      e.stopPropagation();
                      start({ kind: "line", id: l.id, end }, e);
                    }}
                  />
                ))}
            </React.Fragment>
          ))}

        {selEls.length > 1 && (() => {
          const b = union(selEls.map((x) => aabb(x, effH(x))));
          return <Box position="absolute" left={`${b.x * scale - 4}px`} top={`${b.y * scale - 4}px`} w={`${b.w * scale + 8}px`} h={`${b.h * scale + 8}px`} border={`1px dashed ${BRAND}`} />;
        })()}

        {guides.v.map((x) => (
          <Box key={`v${x}`} position="absolute" left={`${x * scale}px`} top="0" bottom="0" w="1px" bg={GUIDE} />
        ))}
        {guides.h.map((y) => (
          <Box key={`h${y}`} position="absolute" top={`${y * scale}px`} left="0" right="0" h="1px" bg={GUIDE} />
        ))}
        {marquee && (
          <Box position="absolute" left={`${marquee.x * scale}px`} top={`${marquee.y * scale}px`} w={`${marquee.w * scale}px`} h={`${marquee.h * scale}px`} bg="rgba(123,88,244,0.08)" border={`1px solid ${BRAND}`} />
        )}
      </Box>
    </Box>
  );
};

export default Stage;
