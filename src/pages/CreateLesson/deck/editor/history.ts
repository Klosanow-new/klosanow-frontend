import React from "react";
import { CanvasSlide } from "../types";

const LIMIT = 150;
const MERGE_MS = 1200;

interface Options {
  /** Show the change but don't add an undo step yet (dragging, typing). */
  transient?: boolean;
  /** Changes with the same key in quick succession become one undo step. */
  merge?: string;
}

/** Slides with undo/redo. */
export const useDeckHistory = (initial: CanvasSlide[]) => {
  const [present, setPresent] = React.useState<CanvasSlide[]>(initial);
  const committed = React.useRef(initial);
  const past = React.useRef<CanvasSlide[][]>([]);
  const future = React.useRef<CanvasSlide[][]>([]);
  const lastMerge = React.useRef<{ key: string; at: number } | null>(null);
  const [, force] = React.useReducer((n: number) => n + 1, 0);

  const set = React.useCallback((update: (s: CanvasSlide[]) => CanvasSlide[], opts: Options = {}) => {
    setPresent((cur) => {
      const next = update(cur);
      if (next === cur) return cur;
      if (opts.transient) return next;
      const now = Date.now();
      const merging = opts.merge && lastMerge.current?.key === opts.merge && now - lastMerge.current.at < MERGE_MS;
      if (!merging) {
        past.current.push(committed.current);
        if (past.current.length > LIMIT) past.current.shift();
      }
      lastMerge.current = opts.merge ? { key: opts.merge, at: now } : null;
      future.current = [];
      committed.current = next;
      return next;
    });
    if (!opts.transient) force();
  }, []);

  /** Turns the transient state reached by dragging into one undo step. */
  const commit = React.useCallback(() => {
    setPresent((cur) => {
      if (cur === committed.current) return cur;
      past.current.push(committed.current);
      if (past.current.length > LIMIT) past.current.shift();
      future.current = [];
      committed.current = cur;
      lastMerge.current = null;
      return cur;
    });
    force();
  }, []);

  const undo = React.useCallback(() => {
    const prev = past.current.pop();
    if (!prev) return;
    future.current.push(committed.current);
    committed.current = prev;
    lastMerge.current = null;
    setPresent(prev);
    force();
  }, []);

  const redo = React.useCallback(() => {
    const next = future.current.pop();
    if (!next) return;
    past.current.push(committed.current);
    committed.current = next;
    lastMerge.current = null;
    setPresent(next);
    force();
  }, []);

  return {
    slides: present,
    set,
    commit,
    undo,
    redo,
    canUndo: past.current.length > 0,
    canRedo: future.current.length > 0,
  };
};
