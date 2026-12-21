import React from "react";
import { Theme } from "../templates";
import { CanvasSlide, Fill, SlideElement } from "../types";

export type ArrangeKind = "front" | "forward" | "backward" | "back";
export type AlignKind = "left" | "center" | "right" | "top" | "middle" | "bottom" | "distributeH" | "distributeV";

export interface EditorApi {
  slide: CanvasSlide;
  theme: Theme;
  themeColors: string[];
  selEls: SlideElement[];
  editingId: string | null;
  tableCell: { r: number; c: number } | null;
  measured: Record<string, number>;
  /** Changes every selected element. */
  updateSelected: (fn: (el: SlideElement) => SlideElement, merge?: string) => void;
  updateElement: (id: string, fn: (el: SlideElement) => SlideElement, merge?: string) => void;
  insert: (el: SlideElement) => void;
  remove: () => void;
  duplicate: () => void;
  arrange: (k: ArrangeKind) => void;
  align: (k: AlignKind) => void;
  group: () => void;
  ungroup: () => void;
  toggleLock: () => void;
  pickImage: (replaceId?: string) => void;
  setBackground: (fill: Fill, merge?: string) => void;
  setEditing: (id: string | null) => void;
  /** Uploads an image and returns its web address, or null if it failed. */
  uploadImage: (file: File) => Promise<string | null>;
}

export const EditorCtx = React.createContext<EditorApi | null>(null);
export const useEditor = () => React.useContext(EditorCtx)!;
