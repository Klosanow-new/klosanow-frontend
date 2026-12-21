import React from "react";
import {
  Box,
  Button,
  Collapse,
  Flex,
  HStack,
  IconButton,
  Menu,
  MenuButton,
  MenuItem,
  MenuList,
  Text,
  Textarea,
  Tooltip,
  useDisclosure,
  useToast,
} from "@chakra-ui/react";
import { RiArrowGoBackLine, RiArrowGoForwardLine, RiArrowLeftLine, RiPlayFill, RiSave3Line, RiStickyNoteLine } from "react-icons/ri";
import { HiChevronDown } from "react-icons/hi2";
import { FileUploadResponseStatus, uploadFile } from "src/utils/file-upload";
import { loadFontsFor } from "../fonts";
import { htmlToText, normaliseBlocks, sanitizeHtml } from "../html";
import { fontsOf } from "../render/CanvasSlideView";
import { LayoutId, THEMES, buildSlide, getTheme } from "../templates";
import { CanvasSlide, Fill, ImageElement, SLIDE_H, SLIDE_W, SlideElement, newId } from "../types";
import { AlignKind, ArrangeKind, EditorApi, EditorCtx } from "./context";
import { cloneElements, hasText, newImage, newText } from "./factory";
import { aabb, moveEl, union } from "./geometry";
import { useDeckHistory } from "./history";
import FormatPanel from "./FormatPanel";
import PresentModal from "./PresentModal";
import SlideList from "./SlideList";
import Stage, { UpdateFn } from "./Stage";
import Toolbar from "./Toolbar";

export interface DeckEditorProps {
  initial: CanvasSlide[];
  lessonTitle: string;
  onBack: (slides: CanvasSlide[]) => void;
  onSaveDraft: (slides: CanvasSlide[]) => Promise<void>;
  onProceed: (slides: CanvasSlide[]) => void;
}

const isTyping = (t: EventTarget | null) => {
  const el = t as HTMLElement | null;
  return !!el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName));
};

const imageSize = (url: string) =>
  new Promise<{ w: number; h: number }>((resolve) => {
    const img = new Image();
    img.onload = () => resolve({ w: img.naturalWidth, h: img.naturalHeight });
    img.onerror = () => resolve({ w: 4, h: 3 });
    img.src = url;
  });

/** Slide titles for lists elsewhere: the template title, else the biggest text. */
export const withTitles = (slides: CanvasSlide[]) =>
  slides.map((s, i) => {
    const texts = s.elements.filter((e) => e.type === "text") as Extract<SlideElement, { type: "text" }>[];
    const pick = texts.find((t) => t.placeholder === "title") ?? [...texts].sort((a, b) => b.style.fontSize - a.style.fontSize)[0];
    const title = pick ? htmlToText(pick.html).slice(0, 80) : "";
    return { ...s, title: title || `Slide ${i + 1}` };
  });

const DeckEditor = ({ initial, lessonTitle, onBack, onSaveDraft, onProceed }: DeckEditorProps) => {
  const toast = useToast();
  const deck = useDeckHistory(initial.length ? initial : [buildSlide("blank", "blank")]);
  const { slides } = deck;
  const [current, setCurrent] = React.useState(0);
  const [selected, setSelected] = React.useState<string[]>([]);
  const [editingId, setEditingId] = React.useState<string | null>(null);
  const [tableCell, setTableCell] = React.useState<{ r: number; c: number } | null>(null);
  const [measured, setMeasured] = React.useState<Record<string, number>>({});
  const [zoom, setZoom] = React.useState<"fit" | number>("fit");
  const [fit, setFit] = React.useState(0.5);
  const [uploading, setUploading] = React.useState(0);
  const [saving, setSaving] = React.useState(false);
  const [dirty, setDirty] = React.useState(false);
  const present = useDisclosure();
  const notes = useDisclosure({ defaultIsOpen: true });
  const areaRef = React.useRef<HTMLDivElement>(null);
  const fileRef = React.useRef<HTMLInputElement>(null);
  const replaceTarget = React.useRef<string | null>(null);
  const pasteCount = React.useRef(0);
  const [, rerender] = React.useReducer((n: number) => n + 1, 0);

  const idx = Math.min(current, slides.length - 1);
  const slide = slides[idx];
  const theme = getTheme(slide.themeId);
  const scale = zoom === "fit" ? fit : zoom;

  React.useEffect(() => setDirty(true), [slides]);
  React.useEffect(() => setDirty(false), []);

  // Fonts change text sizes when they arrive: re-measure.
  React.useEffect(() => {
    loadFontsFor(slides.flatMap(fontsOf));
  }, [slides]);
  React.useEffect(() => {
    const f = () => rerender();
    document.fonts?.addEventListener?.("loadingdone", f);
    return () => document.fonts?.removeEventListener?.("loadingdone", f);
  }, []);

  React.useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => {
      if (!dirty) return;
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  // Fit the slide to the space available.
  React.useLayoutEffect(() => {
    const node = areaRef.current;
    if (!node) return;
    const measure = () => {
      const w = node.clientWidth - 64;
      const h = node.clientHeight - 64;
      setFit(Math.max(0.15, Math.min(w / SLIDE_W, h / SLIDE_H)));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(node);
    return () => ro.disconnect();
  }, [notes.isOpen]);

  const themeColors = React.useMemo(() => [theme.text, theme.muted, theme.accent, theme.accent2, theme.surface, theme.onAccent, ...(theme.bg.kind === "solid" ? [theme.bg.color] : [])], [theme]);

  // ---------- editing ----------

  const updateEls: UpdateFn = React.useCallback(
    (fn, opts) => deck.set((all) => all.map((s, i) => (i === idx ? { ...s, elements: fn(s.elements) } : s)), opts),
    [deck, idx],
  );

  const finishEditing = React.useCallback(() => {
    if (!editingId) return;
    const id = editingId;
    setEditingId(null);
    setTableCell(null);
    updateEls((els) =>
      els.flatMap((e) => {
        if (e.id !== id) return [e];
        if (e.type === "text") {
          const html = normaliseBlocks(sanitizeHtml(e.html));
          // An empty text box the tutor added is just clutter.
          if (!htmlToText(html) && !e.placeholder) return [];
          return [{ ...e, html }];
        }
        if (e.type === "shape" && e.html !== undefined) return [{ ...e, html: normaliseBlocks(sanitizeHtml(e.html)) }];
        if (e.type === "table") return [{ ...e, cells: e.cells.map((r) => r.map((c) => sanitizeHtml(c))) }];
        return [e];
      }),
    );
  }, [editingId, updateEls]);

  const setEditing = React.useCallback(
    (id: string | null) => {
      if (id === editingId) return;
      if (editingId) finishEditing();
      setEditingId(id);
    },
    [editingId, finishEditing],
  );

  const goTo = (i: number) => {
    finishEditing();
    setSelected([]);
    setCurrent(Math.max(0, Math.min(slides.length - 1, i)));
  };

  const selEls = slide.elements.filter((e) => selected.includes(e.id));

  const updateSelected = (fn: (el: SlideElement) => SlideElement, merge?: string) => updateEls((els) => els.map((e) => (selected.includes(e.id) ? fn(e) : e)), { merge });
  const updateElement = (id: string, fn: (el: SlideElement) => SlideElement, merge?: string) => updateEls((els) => els.map((e) => (e.id === id ? fn(e) : e)), { merge });

  const insert = (el: SlideElement) => {
    finishEditing();
    updateEls((els) => [...els, el]);
    setSelected([el.id]);
    if (el.type === "text") setTimeout(() => setEditingId(el.id), 0);
  };

  const remove = () => {
    const ids = selEls.filter((e) => !e.locked).map((e) => e.id);
    if (!ids.length) return;
    setEditingId(null);
    updateEls((els) => els.filter((e) => !ids.includes(e.id)));
    setSelected([]);
  };

  const duplicate = () => {
    if (!selEls.length) return;
    const copies = cloneElements(selEls, 24);
    updateEls((els) => [...els, ...copies]);
    setSelected(copies.map((c) => c.id));
  };

  const arrange = (k: ArrangeKind) =>
    updateEls((els) => {
      const sel = new Set(selected);
      const picked = els.filter((e) => sel.has(e.id));
      const rest = els.filter((e) => !sel.has(e.id));
      if (k === "front") return [...rest, ...picked];
      if (k === "back") return [...picked, ...rest];
      const out = [...els];
      if (k === "forward") {
        for (let i = out.length - 2; i >= 0; i--) if (sel.has(out[i].id) && !sel.has(out[i + 1].id)) [out[i], out[i + 1]] = [out[i + 1], out[i]];
      } else {
        for (let i = 1; i < out.length; i++) if (sel.has(out[i].id) && !sel.has(out[i - 1].id)) [out[i], out[i - 1]] = [out[i - 1], out[i]];
      }
      return out;
    });

  const effH = (e: SlideElement) => Math.max(e.h, measured[e.id] ?? 0);

  const align = (k: AlignKind) => {
    const movable = selEls.filter((e) => !e.locked);
    if (!movable.length) return;
    const frame = movable.length === 1 ? { x: 0, y: 0, w: SLIDE_W, h: SLIDE_H } : union(movable.map((e) => aabb(e, effH(e))));
    if (k === "distributeH" || k === "distributeV") {
      const horiz = k === "distributeH";
      const boxes = movable.map((e) => ({ e, b: aabb(e, effH(e)) })).sort((a, b) => (horiz ? a.b.x - b.b.x : a.b.y - b.b.y));
      const total = boxes.reduce((n, x) => n + (horiz ? x.b.w : x.b.h), 0);
      const gap = ((horiz ? frame.w : frame.h) - total) / (boxes.length - 1);
      let pos = horiz ? frame.x : frame.y;
      const moves = new Map<string, number>();
      boxes.forEach(({ e, b }) => {
        moves.set(e.id, pos - (horiz ? b.x : b.y));
        pos += (horiz ? b.w : b.h) + gap;
      });
      updateEls((els) => els.map((e) => (moves.has(e.id) ? moveEl(e, horiz ? moves.get(e.id)! : 0, horiz ? 0 : moves.get(e.id)!) : e)));
      return;
    }
    updateEls((els) =>
      els.map((e) => {
        if (!movable.find((m) => m.id === e.id)) return e;
        const b = aabb(e, effH(e));
        const dx = k === "left" ? frame.x - b.x : k === "center" ? frame.x + frame.w / 2 - (b.x + b.w / 2) : k === "right" ? frame.x + frame.w - (b.x + b.w) : 0;
        const dy = k === "top" ? frame.y - b.y : k === "middle" ? frame.y + frame.h / 2 - (b.y + b.h / 2) : k === "bottom" ? frame.y + frame.h - (b.y + b.h) : 0;
        return moveEl(e, Math.round(dx), Math.round(dy));
      }),
    );
  };

  const group = () => {
    if (selEls.length < 2) return;
    const g = newId("grp");
    updateSelected((e) => ({ ...e, groupId: g }));
  };
  const ungroup = () => updateSelected((e) => ({ ...e, groupId: undefined }));
  const toggleLock = () => {
    const lock = !selEls.every((e) => e.locked);
    updateSelected((e) => ({ ...e, locked: lock }));
  };
  const setBackground = (fill: Fill, merge?: string) => deck.set((all) => all.map((s, i) => (i === idx ? { ...s, background: fill } : s)), { merge });

  const uploadImage = async (file: File): Promise<string | null> => {
    if (!file.type.startsWith("image/")) {
      toast({ title: "That file isn't a picture", status: "warning", position: "top" });
      return null;
    }
    setUploading((n) => n + 1);
    try {
      const res = await uploadFile(file);
      if (res.status !== FileUploadResponseStatus.Success || !res.data?.url) {
        toast({ title: res.message || "Couldn't upload the picture", status: "error", position: "top" });
        return null;
      }
      return res.data.url;
    } catch {
      toast({ title: "Couldn't upload the picture. Check your connection.", status: "error", position: "top" });
      return null;
    } finally {
      setUploading((n) => n - 1);
    }
  };

  const placeImage = async (file: File, replaceId?: string | null) => {
    const url = await uploadImage(file);
    if (!url) return;
    if (replaceId) {
      updateEls((els) => els.map((e) => (e.id === replaceId && e.type === "image" ? ({ ...e, src: url } as ImageElement) : e)));
      setSelected([replaceId]);
      return;
    }
    const { w, h } = await imageSize(url);
    insert(newImage(url, w, h));
  };

  const pickImage = (replaceId?: string) => {
    replaceTarget.current = replaceId ?? null;
    fileRef.current?.click();
  };

  // ---------- slides ----------

  const addSlide = (layout: LayoutId) => {
    const s = buildSlide(slide.themeId, layout);
    deck.set((all) => [...all.slice(0, idx + 1), s, ...all.slice(idx + 1)]);
    setSelected([]);
    setEditingId(null);
    setCurrent(idx + 1);
  };
  const duplicateSlide = (i: number) => {
    const src = slides[i];
    const copy: CanvasSlide = { ...src, id: newId("slide"), elements: cloneElements(src.elements, 0) };
    deck.set((all) => [...all.slice(0, i + 1), copy, ...all.slice(i + 1)]);
    goTo(i + 1);
  };
  const deleteSlide = (i: number) => {
    if (slides.length < 2) return;
    deck.set((all) => all.filter((_, n) => n !== i));
    setSelected([]);
    setCurrent((c) => Math.max(0, c > i || c === slides.length - 1 ? c - 1 : c));
  };
  const moveSlide = (from: number, to: number) => {
    if (to < 0 || to >= slides.length || from === to) return;
    deck.set((all) => {
      const out = [...all];
      const [m] = out.splice(from, 1);
      out.splice(to, 0, m);
      return out;
    });
    setCurrent(to);
  };

  // ---------- keyboard and clipboard ----------

  const api: EditorApi = {
    slide,
    theme,
    themeColors,
    selEls,
    editingId,
    tableCell,
    measured,
    updateSelected,
    updateElement,
    insert,
    remove,
    duplicate,
    arrange,
    align,
    group,
    ungroup,
    toggleLock,
    pickImage,
    setBackground,
    setEditing,
    uploadImage,
  };
  const apiRef = React.useRef(api);
  apiRef.current = api;
  const stateRef = React.useRef({ selected, editingId, presenting: present.isOpen, slide, undo: deck.undo, redo: deck.redo, finishEditing, updateEls, placeImage });
  stateRef.current = { selected, editingId, presenting: present.isOpen, slide, undo: deck.undo, redo: deck.redo, finishEditing, updateEls, placeImage };

  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const st = stateRef.current;
      const a = apiRef.current;
      if (st.presenting || document.querySelector(".chakra-modal__content-container")) return;
      const mod = e.ctrlKey || e.metaKey;
      if (e.key === "Escape") {
        if (st.editingId) st.finishEditing();
        else setSelected([]);
        return;
      }
      if (isTyping(e.target)) return;
      const k = e.key.toLowerCase();
      if (mod && k === "z") {
        e.preventDefault();
        if (e.shiftKey) st.redo();
        else st.undo();
      } else if (mod && k === "y") {
        e.preventDefault();
        st.redo();
      } else if (mod && k === "d") {
        e.preventDefault();
        a.duplicate();
      } else if (mod && k === "a") {
        e.preventDefault();
        setSelected(st.slide.elements.map((x) => x.id));
      } else if (mod && k === "g") {
        e.preventDefault();
        if (e.shiftKey) a.ungroup();
        else a.group();
      } else if (mod && (e.key === "]" || e.key === "}")) {
        e.preventDefault();
        a.arrange(e.shiftKey ? "front" : "forward");
      } else if (mod && (e.key === "[" || e.key === "{")) {
        e.preventDefault();
        a.arrange(e.shiftKey ? "back" : "backward");
      } else if (e.key === "Delete" || e.key === "Backspace") {
        if (st.selected.length) {
          e.preventDefault();
          a.remove();
        }
      } else if (e.key.startsWith("Arrow") && st.selected.length) {
        e.preventDefault();
        const step = e.shiftKey ? 10 : 1;
        const dx = e.key === "ArrowLeft" ? -step : e.key === "ArrowRight" ? step : 0;
        const dy = e.key === "ArrowUp" ? -step : e.key === "ArrowDown" ? step : 0;
        st.updateEls((els) => els.map((x) => (st.selected.includes(x.id) && !x.locked ? moveEl(x, dx, dy) : x)), { merge: "nudge" });
      } else if (e.key === "Enter" && st.selected.length === 1) {
        const el = st.slide.elements.find((x) => x.id === st.selected[0]);
        if (el && hasText(el) && !el.locked) {
          e.preventDefault();
          a.setEditing(el.id);
        }
      }
    };

    const onCopy = (e: ClipboardEvent, cut = false) => {
      const st = stateRef.current;
      if (isTyping(e.target) || st.editingId || !st.selected.length || st.presenting) return;
      const els = st.slide.elements.filter((x) => st.selected.includes(x.id));
      e.clipboardData?.setData("text/plain", JSON.stringify({ __klosanow: 1, elements: els }));
      e.preventDefault();
      pasteCount.current = 0;
      if (cut) apiRef.current.remove();
    };

    const onPaste = (e: ClipboardEvent) => {
      const st = stateRef.current;
      if (isTyping(e.target) || st.editingId || st.presenting) return;
      const data = e.clipboardData;
      if (!data) return;
      const file = Array.from(data.files).find((f) => f.type.startsWith("image/"));
      if (file) {
        e.preventDefault();
        st.placeImage(file);
        return;
      }
      const text = data.getData("text/plain");
      if (!text) return;
      e.preventDefault();
      try {
        const parsed = JSON.parse(text);
        if (parsed?.__klosanow && Array.isArray(parsed.elements)) {
          pasteCount.current += 1;
          const copies = cloneElements(parsed.elements as SlideElement[], 24 * pasteCount.current);
          st.updateEls((els) => [...els, ...copies]);
          setSelected(copies.map((c) => c.id));
          return;
        }
      } catch {
        /* plain text */
      }
      const el = newText(apiRef.current.theme, "body");
      el.html = text
        .split(/\r?\n/)
        .slice(0, 60)
        .map((l) => `<div>${l.replace(/&/g, "&amp;").replace(/</g, "&lt;") || "<br>"}</div>`)
        .join("");
      apiRef.current.insert({ ...el });
    };

    const copy = (e: ClipboardEvent) => onCopy(e);
    const cut = (e: ClipboardEvent) => onCopy(e, true);
    window.addEventListener("keydown", onKey);
    document.addEventListener("copy", copy);
    document.addEventListener("cut", cut);
    document.addEventListener("paste", onPaste);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("copy", copy);
      document.removeEventListener("cut", cut);
      document.removeEventListener("paste", onPaste);
    };
  }, []);

  // ---------- actions ----------

  const finalSlides = () => withTitles(slides);

  const save = async () => {
    if (uploading) return toast({ title: "Wait for the picture to finish uploading", status: "info", position: "top" });
    finishEditing();
    setSaving(true);
    try {
      await onSaveDraft(finalSlides());
      setDirty(false);
    } finally {
      setSaving(false);
    }
  };

  const zoomLabel = zoom === "fit" ? `Fit (${Math.round(fit * 100 * 2)}%)` : `${Math.round(zoom * 200)}%`;

  return (
    <EditorCtx.Provider value={api}>
      <Flex position="fixed" inset="0" zIndex={1300} direction="column" bg="#F3F2F8">
        {/* App bar */}
        <Flex align="center" gap="2" px="3" h="56px" bg="white" borderBottom="1px solid" borderColor="ink.100" flexShrink={0}>
          <Tooltip label="Back to lesson details" fontSize="xs">
            <IconButton aria-label="Back" icon={<RiArrowLeftLine />} variant="ghost" size="sm" onClick={() => onBack(finalSlides())} />
          </Tooltip>
          <Box minW="0" mr="2">
            <Text fontWeight={800} fontSize="sm" noOfLines={1} color="ink.900">
              {lessonTitle || "Untitled lesson"}
            </Text>
            <Text fontSize="xs" color="ink.500">
              {slides.length} {slides.length === 1 ? "slide" : "slides"} · {getTheme(slides[0]?.themeId).name} design
              {uploading ? " · uploading picture…" : ""}
            </Text>
          </Box>
          <HStack spacing="0.5">
            <Tooltip label="Undo (Ctrl+Z)" fontSize="xs">
              <IconButton aria-label="Undo" icon={<RiArrowGoBackLine />} variant="ghost" size="sm" isDisabled={!deck.canUndo} onClick={deck.undo} />
            </Tooltip>
            <Tooltip label="Redo (Ctrl+Y)" fontSize="xs">
              <IconButton aria-label="Redo" icon={<RiArrowGoForwardLine />} variant="ghost" size="sm" isDisabled={!deck.canRedo} onClick={deck.redo} />
            </Tooltip>
          </HStack>
          <Box flex="1" />
          <Menu>
            <MenuButton as={Button} size="sm" variant="ghost" rightIcon={<HiChevronDown />} fontWeight={600} minW="110px">
              {zoomLabel}
            </MenuButton>
            <MenuList fontSize="sm" minW="140px" zIndex={20}>
              <MenuItem onClick={() => setZoom("fit")}>Fit to screen</MenuItem>
              {[0.25, 0.375, 0.5, 0.625, 0.75].map((z) => (
                <MenuItem key={z} onClick={() => setZoom(z)}>
                  {Math.round(z * 200)}%
                </MenuItem>
              ))}
            </MenuList>
          </Menu>
          <Button size="sm" variant="outline" leftIcon={<RiPlayFill />} onClick={() => (finishEditing(), present.onOpen())}>
            Preview
          </Button>
          <Button size="sm" variant="outline" leftIcon={<RiSave3Line />} onClick={save} isLoading={saving} loadingText="Saving">
            Save draft
          </Button>
          <Button
            size="sm"
            colorScheme="brand"
            onClick={() => {
              if (uploading) return toast({ title: "Wait for the picture to finish uploading", status: "info", position: "top" });
              finishEditing();
              onProceed(finalSlides());
            }}
          >
            Continue to recording
          </Button>
        </Flex>

        <Toolbar />

        <Flex flex="1" minH="0">
          <SlideList slides={slides} current={idx} onSelect={goTo} onAdd={addSlide} onDuplicate={duplicateSlide} onDelete={deleteSlide} onMove={moveSlide} />

          <Flex direction="column" flex="1" minW="0">
            <Box ref={areaRef} flex="1" minH="0" overflow="auto" position="relative" onPointerDown={(e) => e.target === e.currentTarget && (finishEditing(), setSelected([]))}>
              <Flex minW="100%" minH="100%" w="max-content" align="center" justify="center" p="32px" onPointerDown={(e) => e.target === e.currentTarget && (finishEditing(), setSelected([]))}>
                <Stage
                  key={slide.id}
                  slide={slide}
                  scale={scale}
                  selected={selected}
                  onSelect={setSelected}
                  editingId={editingId}
                  onEdit={setEditing}
                  update={updateEls}
                  commit={deck.commit}
                  onImagePick={(id) => pickImage(id)}
                  onTableCell={setTableCell}
                  onMeasure={setMeasured}
                />
              </Flex>
            </Box>
            <Box bg="white" borderTop="1px solid" borderColor="ink.100" flexShrink={0}>
              <Flex align="center" px="3" h="34px" cursor="pointer" onClick={notes.onToggle} gap="2" color="ink.600">
                <RiStickyNoteLine />
                <Text fontSize="xs" fontWeight={700}>
                  Speaker notes
                </Text>
                <Text fontSize="xs" color="ink.400">
                  · for your own reference, never shown to students
                </Text>
                <Box flex="1" />
                <HiChevronDown style={{ transform: notes.isOpen ? undefined : "rotate(180deg)" }} />
              </Flex>
              <Collapse in={notes.isOpen} animateOpacity>
                <Box px="3" pb="3">
                  <Textarea
                    key={slide.id}
                    defaultValue={slide.speakerNotes ?? ""}
                    placeholder="What you want to say on this slide…"
                    rows={3}
                    fontSize="sm"
                    resize="vertical"
                    onChange={(e) => {
                      const v = e.target.value;
                      deck.set((all) => all.map((s, i) => (i === idx ? { ...s, speakerNotes: v } : s)), { merge: `notes-${slide.id}` });
                    }}
                  />
                </Box>
              </Collapse>
            </Box>
          </Flex>

          <FormatPanel />
        </Flex>

        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          hidden
          onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = "";
            if (f) placeImage(f, replaceTarget.current);
          }}
        />
      </Flex>
      <PresentModal slides={slides} start={idx} isOpen={present.isOpen} onClose={present.onClose} />
    </EditorCtx.Provider>
  );
};

export { THEMES };
export default DeckEditor;
