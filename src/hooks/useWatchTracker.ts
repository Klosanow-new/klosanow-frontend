import React from "react";
import { getToken } from "src/utils/constant";

const FLUSH_EVERY_MS = 15_000;

type Range = [number, number];

/** Whole seconds → merged [start, end) ranges. */
const toRanges = (seconds: Set<number>): Range[] => {
  const sorted = Array.from(seconds).sort((a, b) => a - b);
  const out: Range[] = [];
  for (const s of sorted) {
    const last = out[out.length - 1];
    if (last && s <= last[1]) last[1] = Math.max(last[1], s + 1);
    else out.push([s, s + 1]);
  }
  return out;
};

/**
 * Counts the seconds of a lesson video a student actually plays and reports
 * them to the API, which turns them into attendance. Seeking forward plays
 * nothing, so it counts nothing.
 *
 * Reports go out every 15 seconds while playing, on pause or end, when the tab
 * is hidden and when the page closes (with `keepalive`, so the last few seconds
 * survive navigation).
 */
export interface SavedProgress {
  percent: number;
  attended: boolean;
  lastPosition: number;
}

const useWatchTracker = (
  lessonId: string | undefined,
  enabled: boolean,
  onSaved?: (progress: SavedProgress) => void,
) => {
  const savedRef = React.useRef(onSaved);
  savedRef.current = onSaved;
  const pending = React.useRef<Set<number>>(new Set());
  const lastTime = React.useRef<number | null>(null);
  const duration = React.useRef(0);
  const position = React.useRef(0);
  const newSession = React.useRef(true);

  const flush = React.useCallback(() => {
    if (!enabled || !lessonId || !duration.current) return;
    if (!pending.current.size && !newSession.current) return;
    const token = getToken();
    if (!token) return;

    const body = JSON.stringify({
      duration: duration.current,
      ranges: toRanges(pending.current),
      position: position.current,
      newSession: newSession.current,
    });
    pending.current = new Set();
    newSession.current = false;

    const base = String(import.meta.env.VITE_APP_BASE_URL_MVP || "").replace(/\/$/, "");
    fetch(`${base}/courses/progress/${lessonId}`, {
      method: "POST",
      keepalive: true,
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body,
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (json?.data?.tracked) savedRef.current?.(json.data);
      })
      .catch(() => undefined); // Best effort: a missed report only undercounts.
  }, [enabled, lessonId]);

  React.useEffect(() => {
    if (!enabled) return;
    const timer = setInterval(flush, FLUSH_EVERY_MS);
    const onHide = () => document.visibilityState === "hidden" && flush();
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("pagehide", flush);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("pagehide", flush);
      flush();
    };
  }, [enabled, flush]);

  /** Call on every timeupdate. */
  const onTick = React.useCallback(
    (video: HTMLVideoElement) => {
      if (!enabled) return;
      if (Number.isFinite(video.duration) && video.duration > 0)
        duration.current = video.duration;
      const t = video.currentTime;
      position.current = t;
      if (video.paused || video.seeking) {
        lastTime.current = null;
        return;
      }
      const prev = lastTime.current;
      lastTime.current = t;
      if (prev === null) return;
      // timeupdate fires about four times a second; a bigger jump is a seek.
      const maxStep = 1.5 * Math.max(1, video.playbackRate);
      if (t < prev || t - prev > maxStep) return;
      for (let s = Math.floor(prev); s <= Math.floor(t); s++) pending.current.add(s);
    },
    [enabled],
  );

  /** Call on pause, end and seek. */
  const onStop = React.useCallback(
    (video: HTMLVideoElement) => {
      lastTime.current = null;
      if (Number.isFinite(video.duration) && video.duration > 0)
        duration.current = video.duration;
      position.current = video.currentTime;
      flush();
    },
    [flush],
  );

  return { onTick, onStop };
};

export default useWatchTracker;
