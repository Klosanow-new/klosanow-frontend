import React from "react";
import {
  Box,
  Button,
  ButtonGroup,
  Checkbox,
  Flex,
  Grid,
  Input,
  InputGroup,
  InputLeftAddon,
  Kbd,
  Select,
  Slider,
  SliderFilledTrack,
  SliderThumb,
  SliderTrack,
  Stack,
  Switch,
  Text,
} from "@chakra-ui/react";
import { RiImageEditLine } from "react-icons/ri";
import { Border, Fill, ImageElement, LineElement, Shadow, ShapeElement, SlideElement, TableElement, TextElement } from "../types";
import ColorPicker from "./ColorPicker";
import { useEditor } from "./context";

const Section = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <Box px="4" py="3.5" borderBottom="1px solid" borderColor="ink.100">
    <Text fontSize="11px" fontWeight={800} color="ink.500" textTransform="uppercase" letterSpacing="0.08em" mb="2.5">
      {title}
    </Text>
    <Stack spacing="2.5">{children}</Stack>
  </Box>
);

const Row = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <Flex align="center" justify="space-between" gap="3">
    <Text fontSize="sm" color="ink.700" flexShrink={0}>
      {label}
    </Text>
    {children}
  </Flex>
);

const SliderRow = ({ label, value, min, max, step = 1, onChange, suffix = "" }: { label: string; value: number; min: number; max: number; step?: number; onChange: (v: number) => void; suffix?: string }) => (
  <Box>
    <Flex justify="space-between" mb="1">
      <Text fontSize="sm" color="ink.700">
        {label}
      </Text>
      <Text fontSize="xs" color="ink.500" fontWeight={600}>
        {Number.isInteger(step) ? Math.round(value) : value.toFixed(2)}
        {suffix}
      </Text>
    </Flex>
    <Slider value={value} min={min} max={max} step={step} onChange={onChange} focusThumbOnChange={false} aria-label={label}>
      <SliderTrack bg="ink.100">
        <SliderFilledTrack bg="brand.400" />
      </SliderTrack>
      <SliderThumb boxSize="14px" border="2px solid" borderColor="brand.500" />
    </Slider>
  </Box>
);

const NumField = ({ label, value, onCommit }: { label: string; value: number; onCommit: (v: number) => void }) => {
  const [v, setV] = React.useState(String(Math.round(value)));
  React.useEffect(() => setV(String(Math.round(value))), [value]);
  const commit = () => {
    const n = Number(v);
    if (Number.isFinite(n)) onCommit(n);
  };
  return (
    <InputGroup size="sm">
      <InputLeftAddon px="2" fontSize="xs" fontWeight={700} color="ink.500" bg="ink.50">
        {label}
      </InputLeftAddon>
      <Input value={v} onChange={(e) => setV(e.target.value)} onBlur={commit} onKeyDown={(e) => e.key === "Enter" && commit()} borderRadius="md" />
    </InputGroup>
  );
};

export const FillEditor = ({ value, onChange, allowImage, onUploadImage }: { value?: Fill; onChange: (f: Fill, merge?: string) => void; allowImage?: boolean; onUploadImage?: (f: File) => Promise<string | null> }) => {
  const { themeColors } = useEditor();
  const fill: Fill = value ?? { kind: "none" };
  const fileRef = React.useRef<HTMLInputElement>(null);
  const [busy, setBusy] = React.useState(false);
  const kinds: Fill["kind"][] = allowImage ? ["none", "solid", "gradient", "image"] : ["none", "solid", "gradient"];
  const firstColor = fill.kind === "solid" ? fill.color : fill.kind === "gradient" ? fill.from : "#7B58F4";
  return (
    <Stack spacing="2.5">
      <ButtonGroup size="xs" isAttached variant="outline" w="full">
        {kinds.map((k) => (
          <Button
            key={k}
            flex="1"
            bg={fill.kind === k ? "brand.50" : undefined}
            color={fill.kind === k ? "brand.700" : "ink.600"}
            borderColor="ink.200"
            onClick={() => {
              if (k === "none") onChange({ kind: "none" });
              else if (k === "solid") onChange({ kind: "solid", color: firstColor });
              else if (k === "gradient") onChange({ kind: "gradient", from: firstColor, to: "#EC4899", angle: 135 });
              else fileRef.current?.click();
            }}
          >
            {{ none: "None", solid: "Colour", gradient: "Gradient", image: "Picture" }[k]}
          </Button>
        ))}
      </ButtonGroup>
      {fill.kind === "solid" && (
        <Row label="Colour">
          <ColorPicker value={fill.color} onChange={(c) => onChange({ kind: "solid", color: c })} themeColors={themeColors} />
        </Row>
      )}
      {fill.kind === "gradient" && (
        <>
          <Row label="From / to">
            <Flex gap="1.5">
              <ColorPicker value={fill.from} onChange={(c) => onChange({ ...fill, from: c })} themeColors={themeColors} />
              <ColorPicker value={fill.to} onChange={(c) => onChange({ ...fill, to: c })} themeColors={themeColors} />
            </Flex>
          </Row>
          <SliderRow label="Direction" value={fill.angle} min={0} max={360} onChange={(v) => onChange({ ...fill, angle: v }, "grad-angle")} suffix="°" />
        </>
      )}
      {fill.kind === "image" && (
        <>
          <Box h="70px" borderRadius="md" bg={`url("${fill.url}") center / cover`} border="1px solid" borderColor="ink.200" />
          <Button size="sm" leftIcon={<RiImageEditLine />} variant="outline" onClick={() => fileRef.current?.click()} isLoading={busy}>
            Change picture
          </Button>
          <Row label="Tint">
            <ColorPicker value={fill.overlay ?? "#000000"} onChange={(c) => onChange({ ...fill, overlay: c, overlayOpacity: fill.overlayOpacity || 0.35 })} themeColors={themeColors} />
          </Row>
          <SliderRow label="Tint strength" value={(fill.overlayOpacity ?? 0) * 100} min={0} max={90} onChange={(v) => onChange({ ...fill, overlay: fill.overlay ?? "#000000", overlayOpacity: v / 100 }, "tint")} suffix="%" />
        </>
      )}
      {allowImage && (
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          hidden
          onChange={async (e) => {
            const f = e.target.files?.[0];
            e.target.value = "";
            if (!f || !onUploadImage) return;
            setBusy(true);
            const url = await onUploadImage(f);
            setBusy(false);
            if (url) onChange({ kind: "image", url, overlay: "#000000", overlayOpacity: 0 });
          }}
        />
      )}
    </Stack>
  );
};

const BorderEditor = ({ value, onChange }: { value?: Border; onChange: (b: Border | undefined, merge?: string) => void }) => {
  const { themeColors } = useEditor();
  const b = value ?? { color: "#1F2937", width: 0, style: "solid" as const };
  return (
    <Stack spacing="2.5">
      <Row label="Colour">
        <ColorPicker value={b.color} onChange={(c) => onChange({ ...b, color: c, width: b.width || 4 })} themeColors={themeColors} />
      </Row>
      <SliderRow label="Thickness" value={b.width} min={0} max={30} onChange={(v) => onChange(v ? { ...b, width: v } : undefined, "border-w")} />
      {b.width > 0 && (
        <Select size="sm" value={b.style} onChange={(e) => onChange({ ...b, style: e.target.value as Border["style"] })} borderRadius="md">
          <option value="solid">Solid</option>
          <option value="dashed">Dashed</option>
          <option value="dotted">Dotted</option>
        </Select>
      )}
    </Stack>
  );
};

const SHADOWS: [Shadow, string][] = [
  ["none", "None"],
  ["soft", "Soft"],
  ["medium", "Medium"],
  ["strong", "Strong"],
];

const ElementFormat = ({ el }: { el: SlideElement }) => {
  const ed = useEditor();
  const set = (patch: Partial<SlideElement>, merge?: string) => ed.updateElement(el.id, (x) => ({ ...x, ...patch } as SlideElement), merge);
  const h = Math.max(el.h, ed.measured[el.id] ?? 0);

  return (
    <>
      {el.type !== "line" && (
        <Section title="Position and size">
          <Grid templateColumns="1fr 1fr" gap="2">
            <NumField label="X" value={el.x} onCommit={(v) => set({ x: v })} />
            <NumField label="Y" value={el.y} onCommit={(v) => set({ y: v })} />
            <NumField label="W" value={el.w} onCommit={(v) => set({ w: Math.max(10, v) })} />
            <NumField label="H" value={h} onCommit={(v) => set({ h: Math.max(10, v) })} />
          </Grid>
          <SliderRow label="Rotation" value={el.rotation} min={-180} max={180} onChange={(v) => set({ rotation: v }, "rotate")} suffix="°" />
        </Section>
      )}

      {el.type === "text" && (
        <Section title="Text box">
          <FillEditor value={(el as TextElement).fill} onChange={(f, m) => set({ fill: f } as any, m)} />
          <SliderRow label="Inner spacing" value={(el as TextElement).style.padding ?? 0} min={0} max={80} onChange={(v) => ed.updateElement(el.id, (x) => ({ ...x, style: { ...(x as TextElement).style, padding: v } } as SlideElement), "pad")} />
          <SliderRow label="Corner rounding" value={(el as TextElement).radius ?? 0} min={0} max={120} onChange={(v) => set({ radius: v } as any, "radius")} />
          <SliderRow label="Letter spacing" value={(el as TextElement).style.letterSpacing ?? 0} min={-4} max={20} step={0.5} onChange={(v) => ed.updateElement(el.id, (x) => ({ ...x, style: { ...(x as TextElement).style, letterSpacing: v } } as SlideElement), "ls")} />
          {(el as TextElement).style.list && (el as TextElement).style.list !== "none" && (
            <Row label="Bullet colour">
              <ColorPicker value={(el as TextElement).style.listColor ?? (el as TextElement).style.color} onChange={(c) => ed.updateElement(el.id, (x) => ({ ...x, style: { ...(x as TextElement).style, listColor: c } } as SlideElement))} themeColors={ed.themeColors} />
            </Row>
          )}
        </Section>
      )}

      {el.type === "shape" && (
        <Section title="Shape">
          <FillEditor value={(el as ShapeElement).fill} onChange={(f, m) => set({ fill: f } as any, m)} />
          {(el as ShapeElement).shape === "rounded" && <SliderRow label="Corner rounding" value={(el as ShapeElement).radius ?? 28} min={0} max={300} onChange={(v) => set({ radius: v } as any, "radius")} />}
        </Section>
      )}

      {el.type === "image" && (
        <Section title="Picture">
          <Button size="sm" variant="outline" leftIcon={<RiImageEditLine />} onClick={() => ed.pickImage(el.id)}>
            {(el as ImageElement).src ? "Replace picture" : "Add picture"}
          </Button>
          <ButtonGroup size="xs" isAttached variant="outline" w="full">
            {(["cover", "contain"] as const).map((f) => (
              <Button key={f} flex="1" bg={(el as ImageElement).fit === f ? "brand.50" : undefined} color={(el as ImageElement).fit === f ? "brand.700" : "ink.600"} onClick={() => set({ fit: f } as any)}>
                {f === "cover" ? "Fill the frame" : "Show whole picture"}
              </Button>
            ))}
          </ButtonGroup>
          {(el as ImageElement).fit === "cover" && (el as ImageElement).src && (
            <>
              <SliderRow label="Crop left / right" value={(el as ImageElement).focusX ?? 50} min={0} max={100} onChange={(v) => set({ focusX: v } as any, "fx")} suffix="%" />
              <SliderRow label="Crop up / down" value={(el as ImageElement).focusY ?? 50} min={0} max={100} onChange={(v) => set({ focusY: v } as any, "fy")} suffix="%" />
            </>
          )}
          <SliderRow label="Corner rounding" value={(el as ImageElement).radius ?? 0} min={0} max={300} onChange={(v) => set({ radius: v } as any, "radius")} />
          <Input size="sm" placeholder="Describe the picture (for accessibility)" value={(el as ImageElement).alt ?? ""} onChange={(e) => set({ alt: e.target.value } as any, "alt")} borderRadius="md" />
        </Section>
      )}

      {el.type === "line" && (
        <Section title="Line">
          <Row label="Colour">
            <ColorPicker value={(el as LineElement).color} onChange={(c) => set({ color: c } as any)} themeColors={ed.themeColors} />
          </Row>
          <SliderRow label="Thickness" value={(el as LineElement).width} min={1} max={30} onChange={(v) => set({ width: v } as any, "lw")} />
          <Select size="sm" value={(el as LineElement).dash} onChange={(e) => set({ dash: e.target.value } as any)} borderRadius="md">
            <option value="solid">Solid</option>
            <option value="dashed">Dashed</option>
            <option value="dotted">Dotted</option>
          </Select>
          <Flex gap="4">
            <Checkbox size="sm" isChecked={!!(el as LineElement).startArrow} onChange={(e) => set({ startArrow: e.target.checked } as any)}>
              Arrow at start
            </Checkbox>
            <Checkbox size="sm" isChecked={!!(el as LineElement).endArrow} onChange={(e) => set({ endArrow: e.target.checked } as any)}>
              Arrow at end
            </Checkbox>
          </Flex>
        </Section>
      )}

      {el.type === "table" && <TableFormat el={el as TableElement} />}

      {(el.type === "text" || el.type === "shape" || el.type === "image") && (
        <Section title="Border">
          <BorderEditor value={(el as any).border} onChange={(b, m) => set({ border: b } as any, m)} />
        </Section>
      )}
    </>
  );
};

const TableFormat = ({ el }: { el: TableElement }) => {
  const ed = useEditor();
  const cell = ed.tableCell ?? { r: el.cells.length - 1, c: el.colWidths.length - 1 };
  const set = (fn: (t: TableElement) => TableElement) => ed.updateElement(el.id, (x) => fn(x as TableElement));
  const cols = el.colWidths.length;
  const addRow = (at: number) => set((t) => ({ ...t, cells: [...t.cells.slice(0, at), Array(cols).fill(""), ...t.cells.slice(at)], h: t.h + 60 }));
  const addCol = (at: number) =>
    set((t) => {
      const widths = [...t.colWidths.slice(0, at), 1 / (cols + 1), ...t.colWidths.slice(at)];
      const sum = widths.reduce((a, b) => a + b, 0);
      return { ...t, cells: t.cells.map((row) => [...row.slice(0, at), "", ...row.slice(at)]), colWidths: widths.map((w) => w / sum) };
    });
  const delRow = () => el.cells.length > 1 && set((t) => ({ ...t, cells: t.cells.filter((_, i) => i !== cell.r), h: Math.max(60, t.h - 60) }));
  const delCol = () =>
    cols > 1 &&
    set((t) => {
      const widths = t.colWidths.filter((_, i) => i !== cell.c);
      const sum = widths.reduce((a, b) => a + b, 0);
      return { ...t, cells: t.cells.map((row) => row.filter((_, i) => i !== cell.c)), colWidths: widths.map((w) => w / sum) };
    });
  return (
    <Section title="Table">
      <Text fontSize="xs" color="ink.500">
        Double-click the table to type. Changes apply around row {cell.r + 1}, column {cell.c + 1}.
      </Text>
      <Grid templateColumns="1fr 1fr" gap="2">
        <Button size="xs" variant="outline" onClick={() => addRow(cell.r)}>
          Row above
        </Button>
        <Button size="xs" variant="outline" onClick={() => addRow(cell.r + 1)}>
          Row below
        </Button>
        <Button size="xs" variant="outline" onClick={() => addCol(cell.c)}>
          Column left
        </Button>
        <Button size="xs" variant="outline" onClick={() => addCol(cell.c + 1)}>
          Column right
        </Button>
        <Button size="xs" variant="outline" colorScheme="red" onClick={delRow} isDisabled={el.cells.length < 2}>
          Delete row
        </Button>
        <Button size="xs" variant="outline" colorScheme="red" onClick={delCol} isDisabled={cols < 2}>
          Delete column
        </Button>
      </Grid>
      <Row label="Header row">
        <Switch colorScheme="purple" isChecked={el.headerRow} onChange={(e) => set((t) => ({ ...t, headerRow: e.target.checked }))} />
      </Row>
      {el.headerRow && (
        <Row label="Header colours">
          <Flex gap="1.5">
            <ColorPicker value={el.headerFill} onChange={(c) => set((t) => ({ ...t, headerFill: c }))} themeColors={ed.themeColors} />
            <ColorPicker value={el.headerColor} onChange={(c) => set((t) => ({ ...t, headerColor: c }))} themeColors={ed.themeColors} />
          </Flex>
        </Row>
      )}
      <Row label="Striped rows">
        <Switch colorScheme="purple" isChecked={!!el.bandFill} onChange={(e) => set((t) => ({ ...t, bandFill: e.target.checked ? ed.theme.surface : undefined }))} />
      </Row>
      {el.bandFill && (
        <Row label="Stripe colour">
          <ColorPicker value={el.bandFill} onChange={(c) => set((t) => ({ ...t, bandFill: c }))} themeColors={ed.themeColors} />
        </Row>
      )}
      <Row label="Cell / line colours">
        <Flex gap="1.5">
          <ColorPicker value={el.cellFill ?? "transparent"} onChange={(c) => set((t) => ({ ...t, cellFill: c }))} themeColors={ed.themeColors} allowNone />
          <ColorPicker value={el.borderColor} onChange={(c) => set((t) => ({ ...t, borderColor: c }))} themeColors={ed.themeColors} />
        </Flex>
      </Row>
    </Section>
  );
};

const SHORTCUTS: [string, string][] = [
  ["Double-click", "Edit text / add picture"],
  ["Ctrl + Z / Y", "Undo / redo"],
  ["Ctrl + C / V", "Copy / paste"],
  ["Ctrl + D", "Duplicate"],
  ["Ctrl + G", "Group"],
  ["Arrow keys", "Nudge (Shift = 10)"],
  ["Shift + drag", "Keep straight / proportions"],
  ["Alt + drag", "Move without snapping"],
  ["Del", "Delete"],
];

const FormatPanel = () => {
  const ed = useEditor();
  const { selEls } = ed;
  return (
    <Box w="290px" flexShrink={0} bg="white" borderLeft="1px solid" borderColor="ink.100" overflowY="auto" h="full">
      <Box px="4" pt="4" pb="2">
        <Text fontWeight={800} color="ink.900">
          {selEls.length === 0 ? "Slide" : selEls.length === 1 ? { text: "Text", shape: "Shape", image: "Picture", line: "Line", table: "Table" }[selEls[0].type] : `${selEls.length} items selected`}
        </Text>
      </Box>
      {selEls.length === 1 && <ElementFormat el={selEls[0]} />}
      {selEls.length > 0 && (
        <Section title="Effects">
          <SliderRow label="See-through" value={Math.round((1 - (selEls[0].opacity ?? 1)) * 100)} min={0} max={95} onChange={(v) => ed.updateSelected((x) => ({ ...x, opacity: 1 - v / 100 }), "opacity")} suffix="%" />
          <Box>
            <Text fontSize="sm" color="ink.700" mb="1.5">
              Shadow
            </Text>
            <ButtonGroup size="xs" isAttached variant="outline" w="full">
              {SHADOWS.map(([k, l]) => (
                <Button key={k} flex="1" bg={(selEls[0].shadow ?? "none") === k ? "brand.50" : undefined} color={(selEls[0].shadow ?? "none") === k ? "brand.700" : "ink.600"} onClick={() => ed.updateSelected((x) => ({ ...x, shadow: k }))}>
                  {l}
                </Button>
              ))}
            </ButtonGroup>
          </Box>
        </Section>
      )}
      {selEls.length === 0 && (
        <>
          <Section title="Background">
            <FillEditor value={ed.slide.background} onChange={(f, m) => ed.setBackground(f, m)} allowImage onUploadImage={ed.uploadImage} />
          </Section>
          <Section title="Shortcuts">
            {SHORTCUTS.map(([k, v]) => (
              <Flex key={k} justify="space-between" fontSize="xs" gap="2">
                <Kbd fontSize="10px">{k}</Kbd>
                <Text color="ink.600" textAlign="right">
                  {v}
                </Text>
              </Flex>
            ))}
          </Section>
        </>
      )}
    </Box>
  );
};

export default FormatPanel;
