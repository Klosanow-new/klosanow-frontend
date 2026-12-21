import React from "react";
import { Box, Button, Flex, Input, Popover, PopoverBody, PopoverContent, PopoverTrigger, SimpleGrid, Text, Tooltip } from "@chakra-ui/react";

const STANDARD = [
  "#000000", "#1F2937", "#4B5563", "#9CA3AF", "#D1D5DB", "#F3F4F6", "#FFFFFF",
  "#7B58F4", "#4F46E5", "#2563EB", "#0284C7", "#0D9488", "#059669", "#16A34A",
  "#65A30D", "#CA8A04", "#F59E0B", "#EA580C", "#DC2626", "#E11D48", "#DB2777",
  "#C026D3", "#9333EA", "#F5F3FF", "#EFF6FF", "#ECFDF5", "#FFF7ED", "#FDF2F8",
];

const RECENT_KEY = "dk_recent_colors";
const readRecent = (): string[] => {
  try {
    return JSON.parse(localStorage.getItem(RECENT_KEY) ?? "[]").slice(0, 7);
  } catch {
    return [];
  }
};
const pushRecent = (c: string) => {
  const next = [c, ...readRecent().filter((x) => x.toLowerCase() !== c.toLowerCase())].slice(0, 7);
  localStorage.setItem(RECENT_KEY, JSON.stringify(next));
};

const isHex = (v: string) => /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(v);

const Swatch = ({ color, active, onPick }: { color: string; active?: boolean; onPick: (c: string) => void }) => (
  <Tooltip label={color} openDelay={400} fontSize="xs">
    <Box
      as="button"
      type="button"
      aria-label={color}
      w="22px"
      h="22px"
      borderRadius="6px"
      bg={color}
      border="1px solid"
      borderColor={active ? "brand.500" : "rgba(15,23,42,0.15)"}
      boxShadow={active ? "0 0 0 2px var(--chakra-colors-brand-200)" : undefined}
      _hover={{ transform: "scale(1.12)" }}
      transition="transform 0.1s"
      onMouseDown={(e: React.MouseEvent) => e.preventDefault()}
      onClick={() => onPick(color)}
    />
  </Tooltip>
);

interface Props {
  value?: string;
  onChange: (color: string) => void;
  themeColors?: string[];
  /** Custom trigger; defaults to a swatch button. */
  children?: React.ReactNode;
  label?: string;
  allowNone?: boolean;
}

const ColorPicker = ({ value, onChange, themeColors = [], children, label = "Colour", allowNone }: Props) => {
  const [hex, setHex] = React.useState(value && isHex(value) ? value : "");
  const [recent, setRecent] = React.useState<string[]>([]);
  const pick = (c: string) => {
    onChange(c);
    if (c !== "transparent") {
      pushRecent(c);
      setRecent(readRecent());
    }
    if (isHex(c)) setHex(c);
  };
  return (
    <Popover placement="bottom-start" isLazy onOpen={() => setRecent(readRecent())}>
      <PopoverTrigger>
        {children ?? (
          <Button size="sm" variant="outline" h="32px" px="2" aria-label={label} onMouseDown={(e) => e.preventDefault()}>
            <Box w="18px" h="18px" borderRadius="4px" border="1px solid rgba(15,23,42,0.2)" bg={value ?? "transparent"} />
          </Button>
        )}
      </PopoverTrigger>
      <PopoverContent w="252px" borderRadius="xl" boxShadow="xl" onMouseDown={(e) => e.preventDefault()}>
        <PopoverBody p="3">
          {themeColors.length > 0 && (
            <>
              <Text fontSize="xs" fontWeight={700} color="ink.500" mb="1.5">
                Theme colours
              </Text>
              <Flex gap="1.5" wrap="wrap" mb="3">
                {Array.from(new Set(themeColors)).map((c) => (
                  <Swatch key={c} color={c} active={value === c} onPick={pick} />
                ))}
              </Flex>
            </>
          )}
          <Text fontSize="xs" fontWeight={700} color="ink.500" mb="1.5">
            Colours
          </Text>
          <SimpleGrid columns={7} spacing="1.5" mb="3">
            {STANDARD.map((c) => (
              <Swatch key={c} color={c} active={value === c} onPick={pick} />
            ))}
          </SimpleGrid>
          {recent.length > 0 && (
            <>
              <Text fontSize="xs" fontWeight={700} color="ink.500" mb="1.5">
                Recent
              </Text>
              <Flex gap="1.5" mb="3">
                {recent.map((c) => (
                  <Swatch key={c} color={c} active={value === c} onPick={pick} />
                ))}
              </Flex>
            </>
          )}
          <Flex gap="2" align="center">
            <Box as="label" position="relative" w="32px" h="32px" borderRadius="8px" overflow="hidden" border="1px solid rgba(15,23,42,0.15)" cursor="pointer" flexShrink={0} bg="conic-gradient(red, yellow, lime, aqua, blue, magenta, red)" title="Pick any colour">
              <input
                type="color"
                value={isHex(hex) && hex.length === 7 ? hex : "#7b58f4"}
                onChange={(e) => pick(e.target.value)}
                style={{ position: "absolute", inset: 0, opacity: 0, width: "100%", height: "100%", cursor: "pointer" }}
              />
            </Box>
            <Input
              size="sm"
              value={hex}
              placeholder="#7B58F4"
              borderRadius="8px"
              onMouseDown={(e) => e.stopPropagation()}
              onChange={(e) => {
                const v = e.target.value.trim();
                setHex(v);
                if (isHex(v)) onChange(v);
              }}
              onBlur={() => isHex(hex) && pick(hex)}
            />
            {allowNone && (
              <Button size="sm" variant="ghost" onClick={() => pick("transparent")} flexShrink={0}>
                None
              </Button>
            )}
          </Flex>
        </PopoverBody>
      </PopoverContent>
    </Popover>
  );
};

export default ColorPicker;
