import { fontByName } from "./fonts";
import { linesToHtml, escapeHtml } from "./html";
import {
  CanvasSlide,
  Fill,
  ImageElement,
  LineElement,
  ShapeElement,
  SlideElement,
  TableElement,
  TextElement,
  TextStyle,
  newId,
} from "./types";

export interface Theme {
  id: string;
  name: string;
  description: string;
  heading: string;
  body: string;
  bg: Fill;
  text: string;
  muted: string;
  accent: string;
  accent2: string;
  surface: string;
  onAccent: string;
  /** Title, section and closing slides. */
  hero: { bg: Fill; text: string; muted: string; accent: string };
  headingWeight: number;
  headingUpper?: boolean;
  radius: number;
  card: "filled" | "outline" | "shadow";
  /** Background decoration for content slides and for hero slides. */
  decor: (t: Theme, hero: boolean) => SlideElement[];
}

export type LayoutId =
  | "title"
  | "section"
  | "bullets"
  | "twoColumn"
  | "imageText"
  | "textImage"
  | "quote"
  | "comparison"
  | "stats"
  | "threePoints"
  | "steps"
  | "table"
  | "closing"
  | "titleOnly"
  | "blank";

export const LAYOUTS: { id: LayoutId; name: string }[] = [
  { id: "title", name: "Title slide" },
  { id: "section", name: "Section header" },
  { id: "bullets", name: "Title and bullets" },
  { id: "twoColumn", name: "Two columns" },
  { id: "imageText", name: "Image and text" },
  { id: "textImage", name: "Text and image" },
  { id: "threePoints", name: "Three key points" },
  { id: "steps", name: "Steps / process" },
  { id: "comparison", name: "Comparison" },
  { id: "stats", name: "Key numbers" },
  { id: "quote", name: "Quote" },
  { id: "table", name: "Table" },
  { id: "titleOnly", name: "Title only" },
  { id: "closing", name: "Closing / questions" },
  { id: "blank", name: "Blank" },
];

// ---------- element helpers ----------

const solid = (color: string): Fill => ({ kind: "solid", color });

const style = (t: Theme, o: Partial<TextStyle> & { font?: "heading" | "body" }): TextStyle => ({
  fontFamily: o.font === "heading" ? t.heading : t.body,
  fontSize: 30,
  color: t.text,
  align: "left",
  valign: "top",
  lineHeight: 1.4,
  weight: 400,
  ...o,
});

const text = (
  t: Theme,
  box: { x: number; y: number; w: number; h: number },
  html: string,
  s: Partial<TextStyle> & { font?: "heading" | "body" },
  extra: Partial<TextElement> = {},
): TextElement => {
  const { font, ...rest } = s;
  return { id: newId(), type: "text", rotation: 0, opacity: 1, ...box, html, style: style(t, { font, ...rest }), ...extra };
};

const heading = (t: Theme, box: { x: number; y: number; w: number; h: number }, html: string, size: number, color: string, extra: Partial<TextStyle> = {}, el: Partial<TextElement> = {}) =>
  text(t, box, html, { font: "heading", fontSize: size, color, weight: t.headingWeight, lineHeight: 1.12, uppercase: t.headingUpper, letterSpacing: t.headingUpper ? 1 : -0.5, ...extra }, el);

const shape = (o: Partial<ShapeElement> & { x: number; y: number; w: number; h: number; fill: Fill }): ShapeElement => ({
  id: newId(),
  type: "shape",
  shape: "rect",
  rotation: 0,
  opacity: 1,
  ...o,
});

const image = (x: number, y: number, w: number, h: number, radius = 0): ImageElement => ({
  id: newId(),
  type: "image",
  x,
  y,
  w,
  h,
  rotation: 0,
  opacity: 1,
  src: "",
  fit: "cover",
  radius,
});

const line = (x1: number, y1: number, x2: number, y2: number, color: string, width = 3, extra: Partial<LineElement> = {}): LineElement => ({
  id: newId(),
  type: "line",
  x: Math.min(x1, x2),
  y: Math.min(y1, y2),
  w: Math.abs(x2 - x1),
  h: Math.abs(y2 - y1),
  x1,
  y1,
  x2,
  y2,
  rotation: 0,
  opacity: 1,
  color,
  width,
  dash: "solid",
  ...extra,
});

const card = (t: Theme, x: number, y: number, w: number, h: number): ShapeElement =>
  shape({
    x,
    y,
    w,
    h,
    shape: "rounded",
    radius: t.radius,
    fill: solid(t.card === "outline" ? "transparent" : t.surface),
    border: t.card === "outline" ? { color: t.accent, width: 3, style: "solid" } : undefined,
    shadow: t.card === "shadow" ? "soft" : undefined,
  });

const bullets = (lines: string[]) => linesToHtml(lines);

// ---------- layouts ----------

const M = 110; // page margin

const contentTitle = (t: Theme, title: string) => [
  heading(t, { x: M, y: 78, w: 1600 - M * 2, h: 84 }, escapeHtml(title), 58, t.text),
  shape({ x: M, y: 182, w: 84, h: 8, shape: "rounded", radius: 4, fill: solid(t.accent) }),
];

/** Words for a layout, from the AI. Anything left out keeps the template's sample text. */
export interface LayoutContent {
  title?: string;
  subtitle?: string;
  bullets?: string[];
  points?: { heading: string; text: string }[];
  columns?: { heading: string; bullets: string[] }[];
  stats?: { value: string; label: string; text?: string }[];
  quote?: { text: string; attribution?: string };
  table?: string[][];
  /** Section number, shown large on section slides. */
  number?: number;
}

type Build = (t: Theme, c?: LayoutContent) => SlideElement[];

const esc = (s: string) => escapeHtml(s);
/** Smaller text when there is more of it. */
const fit = (base: number, count: number, roomFor: number) => (count > roomFor ? Math.round(base * Math.max(0.78, roomFor / count)) : base);

const LAYOUT_BUILDERS: Record<LayoutId, { hero?: boolean; build: Build }> = {
  title: {
    hero: true,
    build: (t, c) => [
      text(t, { x: M, y: 250, w: 900, h: 40 }, "LESSON", { fontSize: 24, color: t.hero.accent, weight: 700, letterSpacing: 6 }),
      heading(t, { x: M, y: 300, w: 1150, h: 230 }, esc(c?.title ?? "Your lesson title"), c?.title && c.title.length > 36 ? 84 : 104, t.hero.text, {}, { placeholder: "title" }),
      text(t, { x: M, y: 560, w: 1000, h: 50 }, esc(c?.subtitle ?? "What students will learn in this lesson"), { fontSize: 34, color: t.hero.muted, lineHeight: 1.35 }, { placeholder: "subtitle" }),
      text(t, { x: M, y: 740, w: 900, h: 40 }, "Presented by Your name", { fontSize: 24, color: t.hero.muted, weight: 600 }, { placeholder: "author" }),
    ],
  },
  section: {
    hero: true,
    build: (t, c) => [
      text(t, { x: M, y: 250, w: 400, h: 150 }, String(c?.number ?? 1).padStart(2, "0"), { font: "heading", fontSize: 140, color: t.hero.accent, weight: 800, lineHeight: 1 }),
      heading(t, { x: M, y: 430, w: 1200, h: 130 }, esc(c?.title ?? "Section title"), 88, t.hero.text),
      ...(c && !c.subtitle ? [] : [text(t, { x: M, y: 590, w: 1000, h: 50 }, esc(c?.subtitle ?? "A short line about what this part covers"), { fontSize: 32, color: t.hero.muted })]),
    ],
  },
  titleOnly: { build: (t, c) => contentTitle(t, c?.title ?? "Slide title") },
  bullets: {
    build: (t, c) => {
      const items = c?.bullets?.length ? c.bullets : ["Start with the main idea students need to remember", "Add a supporting point with a simple example", "Explain why it matters in real life", "Finish with a question students can think about"];
      return [
        ...contentTitle(t, c?.title ?? "Key ideas"),
        text(t, { x: M, y: 240, w: 1600 - M * 2, h: 560 }, bullets(items), { fontSize: fit(36, items.length, 5), lineHeight: 1.45, list: "bullet", listColor: t.accent }),
      ];
    },
  },
  twoColumn: {
    build: (t, c) => {
      const cols = c?.columns?.length === 2 ? c.columns : [{ heading: "First column", bullets: ["A clear point", "Another point", "A short example"] }, { heading: "Second column", bullets: ["A clear point", "Another point", "A short example"] }];
      return [
        ...contentTitle(t, c?.title ?? "Two sides of the topic"),
        ...cols.flatMap((col, i) => {
          const x = i === 0 ? M : 850;
          return [
            text(t, { x, y: 250, w: 640, h: 50 }, esc(col.heading), { font: "heading", fontSize: 38, color: t.accent, weight: 700 }),
            text(t, { x, y: 320, w: 640, h: 420 }, bullets(col.bullets), { fontSize: fit(32, col.bullets.length, 4), list: "bullet", listColor: t.accent }),
          ];
        }),
      ];
    },
  },
  imageText: {
    build: (t, c) => [
      image(0, 0, 720, 900, 0),
      heading(t, { x: 810, y: 170, w: 680, h: 150 }, esc(c?.title ?? "Explain the picture"), 58, t.text),
      shape({ x: 810, y: 340, w: 84, h: 8, shape: "rounded", radius: 4, fill: solid(t.accent) }),
      text(t, { x: 810, y: 390, w: 680, h: 360 }, linesToHtml(c?.bullets ?? ["Describe what students are looking at and why it matters.", "", "Point out one detail you want them to notice."]), { fontSize: 32, color: t.muted, lineHeight: 1.5 }),
    ],
  },
  textImage: {
    build: (t, c) => [
      heading(t, { x: M, y: 170, w: 680, h: 150 }, esc(c?.title ?? "Show and tell"), 58, t.text),
      shape({ x: M, y: 340, w: 84, h: 8, shape: "rounded", radius: 4, fill: solid(t.accent) }),
      text(t, { x: M, y: 390, w: 680, h: 360 }, bullets(c?.bullets ?? ["What it is", "How it works", "Where you see it"]), { fontSize: 34, list: "check", listColor: t.accent }),
      image(880, 110, 610, 680, t.radius),
    ],
  },
  threePoints: {
    build: (t, c) => {
      const w = 430;
      const gap = 55;
      const pts = c?.points?.length === 3 ? c.points : [0, 1, 2].map((i) => ({ heading: ["First point", "Second point", "Third point"][i], text: "A sentence or two that explains this point simply." }));
      return [
        ...contentTitle(t, c?.title ?? "Three things to remember"),
        ...pts.flatMap((p, i) => {
          const x = M + i * (w + gap);
          return [
            card(t, x, 260, w, 520),
            shape({ x: x + 40, y: 300, w: 84, h: 84, shape: "ellipse", fill: solid(t.accent), html: `<div>${i + 1}</div>`, style: style(t, { font: "heading", fontSize: 40, color: t.onAccent, align: "center", valign: "middle", weight: 800, lineHeight: 1 }) }),
            text(t, { x: x + 40, y: 420, w: w - 80, h: 60 }, esc(p.heading), { font: "heading", fontSize: 36, weight: 700, lineHeight: 1.15 }),
            text(t, { x: x + 40, y: 500, w: w - 80, h: 240 }, esc(p.text), { fontSize: 27, color: t.muted, lineHeight: 1.5 }),
          ];
        }),
      ];
    },
  },
  steps: {
    build: (t, c) => {
      const items = c?.points?.length ? c.points.slice(0, 5) : Array.from({ length: 4 }).map((_, i) => ({ heading: `Step ${i + 1}`, text: "Describe what happens at this stage." }));
      const n = items.length;
      const w = n >= 5 ? 250 : 300;
      const gap = n > 1 ? (1600 - M * 2 - w * n) / (n - 1) : 0;
      return [
        ...contentTitle(t, c?.title ?? "How it works"),
        ...(n > 1 ? [line(M + 50, 360, M + (n - 1) * (w + gap) + 50, 360, t.accent, 4, { dash: "dashed", opacity: 0.6 })] : []),
        ...items.flatMap((p, i) => {
          const x = M + i * (w + gap);
          return [
            shape({ x, y: 310, w: 100, h: 100, shape: "ellipse", fill: solid(t.accent), html: `<div>${i + 1}</div>`, style: style(t, { font: "heading", fontSize: 44, color: t.onAccent, align: "center", valign: "middle", weight: 800, lineHeight: 1 }) }),
            text(t, { x, y: 450, w, h: 60 }, esc(p.heading), { font: "heading", fontSize: n >= 5 ? 30 : 34, weight: 700, lineHeight: 1.15 }),
            text(t, { x, y: 530, w, h: 220 }, esc(p.text), { fontSize: n >= 5 ? 24 : 26, color: t.muted, lineHeight: 1.5 }),
          ];
        }),
      ];
    },
  },
  comparison: {
    build: (t, c) => {
      const cols = c?.columns?.length === 2 ? c.columns : [{ heading: "Option A", bullets: ["Strength or feature", "Another feature", "Where it works best"] }, { heading: "Option B", bullets: ["Strength or feature", "Another feature", "Where it works best"] }];
      return [
        ...contentTitle(t, c?.title ?? "Compare and contrast"),
        ...cols.flatMap((col, i) => {
          const x = i === 0 ? M : 830;
          const color = i === 0 ? t.accent : t.accent2;
          return [
            card(t, x, 250, 660, 540),
            text(t, { x: x + 50, y: 290, w: 560, h: 60 }, esc(col.heading), { font: "heading", fontSize: 40, color, weight: 700 }),
            text(t, { x: x + 50, y: 370, w: 560, h: 380 }, bullets(col.bullets), { fontSize: fit(30, col.bullets.length, 4), list: "check", listColor: color }),
          ];
        }),
      ];
    },
  },
  stats: {
    build: (t, c) => {
      const items = c?.stats?.length ? c.stats.slice(0, 3) : [0, 1, 2].map((i) => ({ value: ["75%", "3x", "12"][i], label: "What this number means", text: "Add the source or a short explanation." }));
      const n = items.length;
      const gap = 55;
      const w = (1600 - M * 2 - gap * (n - 1)) / n;
      return [
        ...contentTitle(t, c?.title ?? "By the numbers"),
        ...items.flatMap((s, i) => {
          const x = M + i * (w + gap);
          return [
            text(t, { x, y: 300, w, h: 150 }, esc(s.value), { font: "heading", fontSize: 130, color: i === 1 ? t.accent2 : t.accent, weight: 800, lineHeight: 1 }),
            text(t, { x, y: 470, w, h: 50 }, esc(s.label), { font: "heading", fontSize: 32, weight: 700 }),
            ...(s.text ? [text(t, { x, y: 530, w, h: 200 }, esc(s.text), { fontSize: 26, color: t.muted, lineHeight: 1.5 })] : []),
          ];
        }),
      ];
    },
  },
  quote: {
    build: (t, c) => [
      text(t, { x: M, y: 120, w: 300, h: 220 }, "“", { font: "heading", fontSize: 300, color: t.accent, weight: 700, lineHeight: 1 }),
      text(t, { x: 220, y: 300, w: 1160, h: 280 }, esc(c?.quote?.text ?? "Put a memorable quote or key sentence here, something students will remember."), { font: "heading", fontSize: c?.quote && c.quote.text.length > 120 ? 44 : 54, italic: true, lineHeight: 1.3, weight: 500 }),
      ...(c && !c.quote?.attribution ? [] : [text(t, { x: 220, y: 640, w: 1000, h: 50 }, esc(`— ${c?.quote?.attribution ?? "Name of the person"}`), { fontSize: 30, color: t.muted, weight: 600 })]),
    ],
  },
  table: {
    build: (t, c) => {
      const cells = c?.table && c.table.length >= 2 ? normaliseRows(c.table) : [
        ["Term", "Meaning", "Example"],
        ["First term", "What it means", "A simple example"],
        ["Second term", "What it means", "A simple example"],
        ["Third term", "What it means", "A simple example"],
      ];
      const cols = cells[0].length;
      const table: TableElement = {
        id: newId(),
        type: "table",
        x: M,
        y: 260,
        w: 1600 - M * 2,
        h: Math.min(560, 110 * cells.length),
        rotation: 0,
        opacity: 1,
        cells,
        colWidths: c?.table ? Array.from({ length: cols }, () => 1 / cols) : [0.28, 0.4, 0.32],
        style: style(t, { fontSize: cells.length > 5 ? 24 : 28, lineHeight: 1.35 }),
        headerRow: true,
        headerFill: t.accent,
        headerColor: t.onAccent,
        borderColor: t.card === "outline" ? t.accent : "rgba(100, 116, 139, 0.25)",
        bandFill: t.surface,
        cellFill: "transparent",
      };
      return [...contentTitle(t, c?.title ?? "Key terms"), table];
    },
  },
  closing: {
    hero: true,
    build: (t, c) => [
      heading(t, { x: M, y: 280, w: 1300, h: 170 }, esc(c?.title ?? "Thank you"), c?.title && c.title.length > 24 ? 92 : 120, t.hero.text),
      text(t, { x: M, y: 480, w: 1100, h: 60 }, esc(c?.subtitle ?? "Questions? Ask them under this lesson."), { fontSize: 38, color: t.hero.muted }),
      ...(c ? [] : [text(t, { x: M, y: 700, w: 900, h: 40 }, "Next lesson: add the topic here", { fontSize: 26, color: t.hero.accent, weight: 700 })]),
    ],
  },
  blank: { build: () => [] },
};

/** Every row the same length as the header. */
const normaliseRows = (rows: string[][]) => {
  const cols = Math.max(2, Math.min(4, rows[0].length));
  return rows.map((r) => Array.from({ length: cols }, (_, i) => r[i] ?? ""));
};

// ---------- themes ----------

const f = (name: string) => fontByName(name).family;
const translucent = (rgb: string, a: number) => `rgba(${rgb}, ${a})`;

export const THEMES: Theme[] = [
  {
    id: "klosanow",
    name: "Klosanow",
    description: "Clean and friendly, in Klosanow purple",
    heading: f("Plus Jakarta Sans"),
    body: f("Plus Jakarta Sans"),
    bg: solid("#FFFFFF"),
    text: "#1B1530",
    muted: "#5E5873",
    accent: "#7B58F4",
    accent2: "#F59E0B",
    surface: "#F5F2FF",
    onAccent: "#FFFFFF",
    hero: { bg: { kind: "gradient", from: "#8B6CF6", to: "#4C2FC9", angle: 135 }, text: "#FFFFFF", muted: "rgba(255,255,255,0.82)", accent: "#FCD34D" },
    headingWeight: 800,
    radius: 28,
    card: "filled",
    decor: (t, hero) =>
      hero
        ? [
            shape({ x: 1080, y: -220, w: 760, h: 760, shape: "ellipse", fill: solid(translucent("255,255,255", 0.1)) }),
            shape({ x: 1260, y: 520, w: 520, h: 520, shape: "ellipse", fill: solid(translucent("255,255,255", 0.08)) }),
          ]
        : [shape({ x: 1440, y: -90, w: 260, h: 260, shape: "ellipse", fill: solid(t.surface) })],
  },
  {
    id: "midnight",
    name: "Midnight",
    description: "Dark and modern, great for tech topics",
    heading: f("Space Grotesk"),
    body: f("Inter"),
    bg: solid("#0B1220"),
    text: "#E6EDF7",
    muted: "#94A3B8",
    accent: "#38BDF8",
    accent2: "#A78BFA",
    surface: "#131D31",
    onAccent: "#04111D",
    hero: { bg: { kind: "gradient", from: "#0B1220", to: "#1E2A44", angle: 160 }, text: "#F8FAFC", muted: "#A5B4C8", accent: "#38BDF8" },
    headingWeight: 700,
    radius: 20,
    card: "filled",
    decor: (t, hero) =>
      hero
        ? [
            shape({ x: 1050, y: 120, w: 660, h: 660, shape: "ellipse", fill: { kind: "none" }, border: { color: translucent("56,189,248", 0.45), width: 3, style: "solid" } }),
            shape({ x: 1180, y: 250, w: 400, h: 400, shape: "ellipse", fill: solid(translucent("56,189,248", 0.12)) }),
          ]
        : [shape({ x: 1500, y: 60, w: 40, h: 40, shape: "ellipse", fill: solid(t.accent2) })],
  },
  {
    id: "scholar",
    name: "Scholar",
    description: "Classic serif look for humanities and law",
    heading: f("Playfair Display"),
    body: f("Source Serif"),
    bg: solid("#FBF7EF"),
    text: "#1F2A24",
    muted: "#56635B",
    accent: "#1F5C45",
    accent2: "#B8891C",
    surface: "#F1E9D8",
    onAccent: "#FBF7EF",
    hero: { bg: solid("#1F5C45"), text: "#FBF7EF", muted: "rgba(251,247,239,0.8)", accent: "#E3B84A" },
    headingWeight: 700,
    radius: 6,
    card: "outline",
    decor: (t, hero) => {
      const c = hero ? "#E3B84A" : t.accent2;
      return [line(60, 50, 1540, 50, c, 2), line(60, 60, 1540, 60, c, 1), line(60, 840, 1540, 840, c, 1), line(60, 850, 1540, 850, c, 2)];
    },
  },
  {
    id: "sunrise",
    name: "Sunrise",
    description: "Warm and energetic colours",
    heading: f("Poppins"),
    body: f("Nunito"),
    bg: { kind: "gradient", from: "#FFF7ED", to: "#FFFFFF", angle: 160 },
    text: "#2B1B12",
    muted: "#7C5E4C",
    accent: "#F97316",
    accent2: "#EC4899",
    surface: "#FFFFFF",
    onAccent: "#FFFFFF",
    hero: { bg: { kind: "gradient", from: "#FFEDD5", to: "#FCE7F3", angle: 135 }, text: "#2B1B12", muted: "#7C5E4C", accent: "#EA580C" },
    headingWeight: 700,
    radius: 32,
    card: "shadow",
    decor: (_t, hero) =>
      hero
        ? [
            shape({ x: 1050, y: 300, w: 760, h: 760, shape: "ellipse", fill: { kind: "gradient", from: "#FB923C", to: "#EC4899", angle: 135 } }),
            shape({ x: 1000, y: 120, w: 140, h: 140, shape: "ellipse", fill: solid("#FDBA74") }),
          ]
        : [shape({ x: 1420, y: 700, w: 360, h: 360, shape: "ellipse", fill: { kind: "gradient", from: "#FDBA74", to: "#F9A8D4", angle: 135 }, opacity: 0.55 })],
  },
  {
    id: "ocean",
    name: "Ocean",
    description: "Calm blues for science and health",
    heading: f("Montserrat"),
    body: f("Open Sans"),
    bg: solid("#FFFFFF"),
    text: "#0F2A3F",
    muted: "#4B6478",
    accent: "#0284C7",
    accent2: "#0D9488",
    surface: "#F0F9FF",
    onAccent: "#FFFFFF",
    hero: { bg: { kind: "gradient", from: "#075985", to: "#0EA5E9", angle: 120 }, text: "#FFFFFF", muted: "rgba(255,255,255,0.85)", accent: "#99F6E4" },
    headingWeight: 800,
    radius: 18,
    card: "filled",
    decor: (t, hero) =>
      hero
        ? [
            shape({ x: -200, y: 700, w: 2000, h: 500, shape: "ellipse", fill: solid(translucent("255,255,255", 0.1)) }),
            shape({ x: 300, y: 780, w: 1700, h: 400, shape: "ellipse", fill: solid(translucent("255,255,255", 0.08)) }),
          ]
        : [shape({ x: 0, y: 0, w: 1600, h: 14, fill: { kind: "gradient", from: t.accent, to: t.accent2, angle: 90 } })],
  },
  {
    id: "bold",
    name: "Bold",
    description: "High contrast black and yellow",
    heading: f("Bebas Neue"),
    body: f("Inter"),
    bg: solid("#111111"),
    text: "#FFFFFF",
    muted: "#A3A3A3",
    accent: "#FACC15",
    accent2: "#FB7185",
    surface: "#1D1D1D",
    onAccent: "#111111",
    hero: { bg: solid("#111111"), text: "#FFFFFF", muted: "#D4D4D4", accent: "#FACC15" },
    headingWeight: 400,
    headingUpper: true,
    radius: 4,
    card: "filled",
    decor: (t, hero) =>
      hero ? [shape({ x: 1260, y: 0, w: 340, h: 900, fill: solid(t.accent) }), shape({ x: 1200, y: 640, w: 120, h: 120, fill: solid(t.accent2) })] : [shape({ x: 0, y: 0, w: 22, h: 900, fill: solid(t.accent) })],
  },
  {
    id: "nature",
    name: "Nature",
    description: "Soft greens with an elegant serif",
    heading: f("Fraunces"),
    body: f("DM Sans"),
    bg: solid("#F3F8F1"),
    text: "#1D2B1F",
    muted: "#55685A",
    accent: "#2F855A",
    accent2: "#C0841A",
    surface: "#FFFFFF",
    onAccent: "#FFFFFF",
    hero: { bg: solid("#E4F0DF"), text: "#16301E", muted: "#4A5F4F", accent: "#2F855A" },
    headingWeight: 700,
    radius: 36,
    card: "shadow",
    decor: (_t, hero) =>
      hero
        ? [
            shape({ x: 1120, y: -120, w: 620, h: 520, shape: "rounded", radius: 260, rotation: -18, fill: solid("#C6E2BD") }),
            shape({ x: 1240, y: 500, w: 460, h: 460, shape: "rounded", radius: 230, rotation: 22, fill: solid("#A7D19A"), opacity: 0.8 }),
          ]
        : [shape({ x: 1430, y: 690, w: 320, h: 300, shape: "rounded", radius: 150, rotation: 20, fill: solid("#D5EACD") })],
  },
  {
    id: "minimal",
    name: "Minimal",
    description: "Lots of white space, one red accent",
    heading: f("Inter"),
    body: f("Inter"),
    bg: solid("#FFFFFF"),
    text: "#111827",
    muted: "#6B7280",
    accent: "#E11D48",
    accent2: "#111827",
    surface: "#F9FAFB",
    onAccent: "#FFFFFF",
    hero: { bg: solid("#FFFFFF"), text: "#111827", muted: "#6B7280", accent: "#E11D48" },
    headingWeight: 800,
    radius: 12,
    card: "outline",
    decor: (t, hero) => (hero ? [shape({ x: 110, y: 200, w: 120, h: 10, fill: solid(t.accent) })] : []),
  },
  {
    id: "campus",
    name: "Campus",
    description: "Navy and gold, a university feel",
    heading: f("Raleway"),
    body: f("Lato"),
    bg: solid("#FFFFFF"),
    text: "#172554",
    muted: "#475569",
    accent: "#1D4ED8",
    accent2: "#D97706",
    surface: "#EFF6FF",
    onAccent: "#FFFFFF",
    hero: { bg: solid("#172554"), text: "#FFFFFF", muted: "rgba(255,255,255,0.8)", accent: "#FBBF24" },
    headingWeight: 800,
    radius: 14,
    card: "filled",
    decor: (t, hero) =>
      hero
        ? [shape({ x: 1180, y: 0, w: 420, h: 900, fill: solid("#1E3A8A") }), shape({ x: 1180, y: 0, w: 14, h: 900, fill: solid("#FBBF24") })]
        : [shape({ x: 0, y: 0, w: 30, h: 900, fill: solid("#172554") }), shape({ x: 0, y: 0, w: 30, h: 140, fill: solid(t.accent2) })],
  },
  {
    id: "pastel",
    name: "Pastel",
    description: "Playful lilac and pink",
    heading: f("Outfit"),
    body: f("Outfit"),
    bg: solid("#FAF5FF"),
    text: "#2E1065",
    muted: "#6B5B8A",
    accent: "#A855F7",
    accent2: "#EC4899",
    surface: "#FFFFFF",
    onAccent: "#FFFFFF",
    hero: { bg: { kind: "gradient", from: "#F3E8FF", to: "#FCE7F3", angle: 135 }, text: "#2E1065", muted: "#6B5B8A", accent: "#A855F7" },
    headingWeight: 700,
    radius: 40,
    card: "shadow",
    decor: (_t, hero) =>
      hero
        ? [
            shape({ x: 1150, y: 80, w: 300, h: 300, shape: "ellipse", fill: solid("#F5D0FE") }),
            shape({ x: 1300, y: 420, w: 420, h: 420, shape: "ellipse", fill: solid("#FBCFE8") }),
            shape({ x: 1080, y: 600, w: 160, h: 160, shape: "star", fill: solid("#C4B5FD") }),
          ]
        : [shape({ x: 1460, y: 40, w: 100, h: 100, shape: "star", fill: solid("#F5D0FE") })],
  },
];

export const BLANK_THEME: Theme = {
  ...THEMES.find((t) => t.id === "minimal")!,
  id: "blank",
  name: "Blank",
  description: "Start from an empty white slide",
  accent: "#7B58F4",
  hero: { bg: solid("#FFFFFF"), text: "#111827", muted: "#6B7280", accent: "#7B58F4" },
  decor: () => [],
};

export const getTheme = (id?: string) => THEMES.find((t) => t.id === id) ?? (id === "blank" ? BLANK_THEME : THEMES[0]);

export const buildSlide = (themeId: string, layoutId: LayoutId, words?: LayoutContent): CanvasSlide => {
  const t = getTheme(themeId);
  const def = LAYOUT_BUILDERS[layoutId];
  const hero = !!def.hero;
  const content = def.build(t, words);
  const elements = layoutId === "blank" ? [] : [...t.decor(t, hero), ...content];
  return {
    id: newId("slide"),
    layout: "canvas",
    title: words?.title ?? LAYOUTS.find((l) => l.id === layoutId)?.name ?? "Slide",
    themeId: t.id,
    layoutId,
    background: hero ? t.hero.bg : t.bg,
    elements,
  };
};

/** The slides a new lesson starts with. */
export const starterDeck = (themeId: string): CanvasSlide[] =>
  themeId === "blank" ? [buildSlide("blank", "blank")] : (["title", "bullets", "textImage", "closing"] as LayoutId[]).map((l) => buildSlide(themeId, l));
