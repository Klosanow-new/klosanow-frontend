import { ShapeKind } from "../types";

const star = () => {
  const pts: string[] = [];
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? 50 : 21;
    const a = (Math.PI / 5) * i - Math.PI / 2;
    pts.push(`${(50 + r * Math.cos(a)).toFixed(2)},${(52 + r * Math.sin(a) * 1.04).toFixed(2)}`);
  }
  return `M${pts.join(" L")} Z`;
};

/** Paths drawn in a 100 x 100 box that stretches to the shape's size. */
export const SHAPE_PATHS: Partial<Record<ShapeKind, string>> = {
  triangle: "M50,0 L100,100 L0,100 Z",
  diamond: "M50,0 L100,50 L50,100 L0,50 Z",
  pentagon: "M50,0 L100,38 L81,100 L19,100 L0,38 Z",
  hexagon: "M25,0 L75,0 L100,50 L75,100 L25,100 L0,50 Z",
  star: star(),
  arrowRight: "M0,30 L62,30 L62,0 L100,50 L62,100 L62,70 L0,70 Z",
  arrowLeft: "M100,30 L38,30 L38,0 L0,50 L38,100 L38,70 L100,70 Z",
  chevron: "M0,0 L72,0 L100,50 L72,100 L0,100 L28,50 Z",
  speech: "M0,0 L100,0 L100,76 L42,76 L20,100 L24,76 L0,76 Z",
  plus: "M36,0 L64,0 L64,36 L100,36 L100,64 L64,64 L64,100 L36,100 L36,64 L0,64 L0,36 L36,36 Z",
};

export const SHAPE_LABELS: Record<ShapeKind, string> = {
  rect: "Rectangle",
  rounded: "Rounded rectangle",
  ellipse: "Circle / oval",
  triangle: "Triangle",
  diamond: "Diamond",
  pentagon: "Pentagon",
  hexagon: "Hexagon",
  star: "Star",
  arrowRight: "Arrow right",
  arrowLeft: "Arrow left",
  chevron: "Chevron",
  speech: "Speech bubble",
  plus: "Plus",
};
