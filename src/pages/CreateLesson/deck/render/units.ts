import { Fill, Shadow } from "../types";

/** Slide units → container units. 1600 units = 100cqw. */
export const u = (n: number) => `${(n / 16).toFixed(4)}cqw`;

export const fillCss = (fill?: Fill): string => {
  if (!fill || fill.kind === "none") return "transparent";
  if (fill.kind === "solid") return fill.color;
  if (fill.kind === "gradient") return `linear-gradient(${fill.angle}deg, ${fill.from}, ${fill.to})`;
  const overlay =
    fill.overlay && (fill.overlayOpacity ?? 0) > 0
      ? `linear-gradient(${withAlpha(fill.overlay, fill.overlayOpacity ?? 0)}, ${withAlpha(fill.overlay, fill.overlayOpacity ?? 0)}), `
      : "";
  return `${overlay}url("${encodeURI(fill.url)}") center / cover no-repeat`;
};

export const shadowCss = (s?: Shadow) => {
  switch (s) {
    case "soft":
      return `drop-shadow(0 ${u(6)} ${u(14)} rgba(15, 23, 42, 0.14))`;
    case "medium":
      return `drop-shadow(0 ${u(10)} ${u(24)} rgba(15, 23, 42, 0.22))`;
    case "strong":
      return `drop-shadow(0 ${u(16)} ${u(36)} rgba(15, 23, 42, 0.34))`;
    default:
      return undefined;
  }
};

/** #rrggbb + alpha → rgba(). Other colour formats pass through. */
export const withAlpha = (color: string, alpha: number) => {
  const m = /^#([0-9a-f]{6})$/i.exec(color.trim());
  if (!m) return color;
  const n = parseInt(m[1], 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
};
