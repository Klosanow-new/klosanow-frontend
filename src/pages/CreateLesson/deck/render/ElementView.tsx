import React from "react";
import { HiOutlinePhoto } from "react-icons/hi2";
import { ImageElement, LineElement, ShapeElement, SlideElement, TableElement, TextElement, TextStyle } from "../types";
import { SHAPE_PATHS } from "./shapes";
import { fillCss, shadowCss, u } from "./units";

export interface ElementEditProps {
  /** This element's text (or table cells) can be typed into. */
  editing?: boolean;
  /** Select all text when editing starts (used for template placeholder text). */
  selectAllOnEdit?: boolean;
  onTextInput?: (html: string) => void;
  onCellInput?: (row: number, col: number, html: string) => void;
  onCellFocus?: (row: number, col: number) => void;
  /** Table cell that gets the cursor when editing starts. */
  focusCell?: { r: number; c: number } | null;
}

interface Props extends ElementEditProps {
  el: SlideElement;
  /** Editor-only visuals, e.g. empty image placeholders. */
  editor?: boolean;
}

export const textCss = (s: TextStyle): React.CSSProperties => {
  const weight = s.bold ? Math.max(700, s.weight ?? 700) : s.weight ?? 400;
  const deco = [s.underline && "underline", s.strike && "line-through"].filter(Boolean).join(" ");
  return {
    fontFamily: s.fontFamily,
    fontSize: u(s.fontSize),
    color: s.color,
    fontWeight: weight,
    fontStyle: s.italic ? "italic" : "normal",
    textDecoration: deco || "none",
    textTransform: s.uppercase ? "uppercase" : "none",
    textAlign: s.align,
    lineHeight: s.lineHeight,
    letterSpacing: s.letterSpacing ? u(s.letterSpacing) : undefined,
  };
};

const justify = { top: "flex-start", middle: "center", bottom: "flex-end" } as const;

const placeCaret = (node: HTMLElement, selectAll: boolean) => {
  const range = document.createRange();
  range.selectNodeContents(node);
  if (!selectAll) range.collapse(false);
  const sel = window.getSelection();
  sel?.removeAllRanges();
  sel?.addRange(range);
};

/** contentEditable that React never re-renders, so the caret doesn't jump while typing. */
export const EditableHtml = ({
  html,
  onInput,
  onFocus,
  className,
  style,
  autoFocus,
  selectAll,
}: {
  html: string;
  onInput: (html: string) => void;
  onFocus?: () => void;
  className?: string;
  style?: React.CSSProperties;
  autoFocus?: boolean;
  selectAll?: boolean;
}) => {
  const ref = React.useRef<HTMLDivElement>(null);
  React.useLayoutEffect(() => {
    const node = ref.current;
    if (!node) return;
    node.innerHTML = html || "<div><br></div>";
    if (autoFocus) {
      node.focus({ preventScroll: true });
      placeCaret(node, !!selectAll);
    }
    // Mount only: later renders must not overwrite what the tutor is typing.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <div
      ref={ref}
      className={className}
      style={style}
      contentEditable
      suppressContentEditableWarning
      spellCheck
      onInput={(e) => onInput((e.currentTarget as HTMLDivElement).innerHTML)}
      onFocus={onFocus}
      onPaste={(e) => {
        // Paste as plain text: formatting from Word or web pages breaks slide styles.
        e.preventDefault();
        const text = e.clipboardData.getData("text/plain");
        document.execCommand("insertText", false, text);
      }}
      onPointerDown={(e) => e.stopPropagation()}
    />
  );
};

const TextBody = ({
  html,
  style,
  editing,
  selectAll,
  onInput,
}: {
  html: string;
  style: TextStyle;
  editing?: boolean;
  selectAll?: boolean;
  onInput?: (html: string) => void;
}) => {
  const cls = `dk-text dk-list-${style.list ?? "none"}`;
  const css = { ...textCss(style), ["--dk-list-color" as any]: style.listColor ?? undefined };
  return (
    <div className="dk-textbox" style={{ justifyContent: justify[style.valign], padding: u(style.padding ?? 0) }}>
      {editing && onInput ? (
        <EditableHtml html={html} onInput={onInput} className={cls} style={css} autoFocus selectAll={selectAll} />
      ) : (
        <div className={cls} style={css} dangerouslySetInnerHTML={{ __html: html }} />
      )}
    </div>
  );
};

const borderCss = (b?: { color: string; width: number; style: string }) =>
  b && b.width > 0 ? `${u(b.width)} ${b.style} ${b.color}` : undefined;

const ShapeView = ({ el, editing, selectAllOnEdit, onTextInput }: { el: ShapeElement } & ElementEditProps) => {
  const path = SHAPE_PATHS[el.shape];
  const gradId = `g-${el.id}`;
  const hasText = !!el.style && (editing || !!el.html);
  return (
    <>
      {path ? (
        <svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none" style={{ display: "block", overflow: "visible" }}>
          {el.fill.kind === "gradient" && (
            <defs>
              <linearGradient id={gradId} gradientTransform={`rotate(${el.fill.angle - 90}, 0.5, 0.5)`}>
                <stop offset="0" stopColor={el.fill.from} />
                <stop offset="1" stopColor={el.fill.to} />
              </linearGradient>
            </defs>
          )}
          <path
            d={path}
            fill={el.fill.kind === "solid" ? el.fill.color : el.fill.kind === "gradient" ? `url(#${gradId})` : "none"}
            stroke={el.border && el.border.width > 0 ? el.border.color : "none"}
            style={{ strokeWidth: el.border ? u(el.border.width) : 0 }}
            strokeDasharray={el.border?.style === "dashed" ? "6 4" : el.border?.style === "dotted" ? "1 3" : undefined}
            vectorEffect="non-scaling-stroke"
            strokeLinejoin="round"
          />
        </svg>
      ) : (
        <div
          style={{
            width: "100%",
            height: "100%",
            background: fillCss(el.fill),
            border: borderCss(el.border),
            borderRadius: el.shape === "ellipse" ? "50%" : el.shape === "rounded" ? u(el.radius ?? 28) : 0,
            boxSizing: "border-box",
          }}
        />
      )}
      {hasText && el.style && (
        <div style={{ position: "absolute", inset: 0 }}>
          <TextBody html={el.html ?? ""} style={el.style} editing={editing} selectAll={selectAllOnEdit} onInput={onTextInput} />
        </div>
      )}
    </>
  );
};

const ImageView = ({ el, editor }: { el: ImageElement; editor?: boolean }) =>
  el.src ? (
    <img
      src={el.src}
      alt={el.alt ?? ""}
      draggable={false}
      style={{
        width: "100%",
        height: "100%",
        objectFit: el.fit,
        objectPosition: `${el.focusX ?? 50}% ${el.focusY ?? 50}%`,
        borderRadius: u(el.radius ?? 0),
        border: borderCss(el.border),
        boxSizing: "border-box",
        display: "block",
        userSelect: "none",
      }}
    />
  ) : editor ? (
    <div className="dk-img-placeholder" style={{ borderRadius: u(el.radius ?? 0) }}>
      <HiOutlinePhoto style={{ width: "2.6cqw", height: "2.6cqw" }} />
      <span>Double-click to add an image</span>
    </div>
  ) : null;

const LineView = ({ el }: { el: LineElement }) => {
  const id = `ar-${el.id}`;
  const w = Math.max(el.w, 1);
  const h = Math.max(el.h, 1);
  const dash = el.dash === "dashed" ? `${el.width * 3} ${el.width * 2}` : el.dash === "dotted" ? `0 ${el.width * 2}` : undefined;
  return (
    <svg width="100%" height="100%" viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" style={{ display: "block", overflow: "visible" }}>
      <defs>
        <marker id={id} viewBox="0 0 10 10" refX="7" refY="5" markerWidth="4" markerHeight="4" orient="auto-start-reverse">
          <path d="M0,0 L10,5 L0,10 z" fill={el.color} />
        </marker>
      </defs>
      <line
        x1={el.x1 - el.x}
        y1={el.y1 - el.y}
        x2={el.x2 - el.x}
        y2={el.y2 - el.y}
        stroke={el.color}
        strokeWidth={el.width}
        strokeLinecap="round"
        strokeDasharray={dash}
        markerStart={el.startArrow ? `url(#${id})` : undefined}
        markerEnd={el.endArrow ? `url(#${id})` : undefined}
      />
    </svg>
  );
};

const TableView = ({ el, editing, onCellInput, onCellFocus, focusCell }: { el: TableElement } & ElementEditProps) => {
  const base = textCss(el.style);
  return (
    <table className="dk-table" style={{ height: u(el.h) }}>
      <colgroup>
        {el.colWidths.map((w, i) => (
          <col key={i} style={{ width: `${w * 100}%` }} />
        ))}
      </colgroup>
      <tbody>
        {el.cells.map((row, r) => {
          const header = el.headerRow && r === 0;
          const band = !header && el.bandFill && (r - (el.headerRow ? 1 : 0)) % 2 === 1;
          return (
            <tr key={r}>
              {row.map((cell, c) => {
                const style: React.CSSProperties = {
                  ...base,
                  fontWeight: header ? 700 : base.fontWeight,
                  color: header ? el.headerColor : base.color,
                  background: header ? el.headerFill : band ? el.bandFill : el.cellFill ?? "transparent",
                  border: `${u(2)} solid ${el.borderColor}`,
                  padding: `${u(10)} ${u(16)}`,
                };
                return (
                  <td key={c} style={style} data-r={r} data-c={c}>
                    {editing && onCellInput ? (
                      <EditableHtml
                        html={cell}
                        className="dk-text"
                        style={{ minHeight: "1.2em" }}
                        onInput={(h) => onCellInput(r, c, h)}
                        onFocus={() => onCellFocus?.(r, c)}
                        autoFocus={focusCell ? focusCell.r === r && focusCell.c === c : r === 0 && c === 0}
                      />
                    ) : (
                      <div className="dk-text" dangerouslySetInnerHTML={{ __html: cell }} />
                    )}
                  </td>
                );
              })}
            </tr>
          );
        })}
      </tbody>
    </table>
  );
};

const ElementView = ({ el, editor, ...edit }: Props) => {
  const autoHeight = el.type === "text" || el.type === "table";
  const style: React.CSSProperties = {
    left: u(el.x),
    top: u(el.y),
    width: u(Math.max(el.w, el.type === "line" ? 1 : 0)),
    height: autoHeight ? undefined : u(Math.max(el.h, el.type === "line" ? 1 : 0)),
    minHeight: autoHeight ? u(el.h) : undefined,
    transform: el.rotation ? `rotate(${el.rotation}deg)` : undefined,
    opacity: el.opacity,
    filter: shadowCss(el.shadow),
  };

  let body: React.ReactNode = null;
  if (el.type === "text") {
    const t = el as TextElement;
    style.background = fillCss(t.fill);
    style.border = borderCss(t.border);
    style.borderRadius = t.radius ? u(t.radius) : undefined;
    body = <TextBody html={t.html} style={t.style} editing={edit.editing} selectAll={edit.selectAllOnEdit} onInput={edit.onTextInput} />;
  } else if (el.type === "shape") body = <ShapeView el={el} {...edit} />;
  else if (el.type === "image") body = <ImageView el={el} editor={editor} />;
  else if (el.type === "line") body = <LineView el={el} />;
  else if (el.type === "table") body = <TableView el={el} {...edit} />;

  return (
    <div className="dk-el" data-el-id={el.id} style={style}>
      {body}
    </div>
  );
};

export default React.memo(ElementView);
