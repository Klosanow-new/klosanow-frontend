import React from "react";
import {
  Box,
  Button,
  Divider,
  Flex,
  HStack,
  IconButton,
  Input,
  Menu,
  MenuButton,
  MenuDivider,
  MenuGroup,
  MenuItem,
  MenuList,
  Popover,
  PopoverBody,
  PopoverContent,
  PopoverTrigger,
  SimpleGrid,
  Text,
  Tooltip,
  useDisclosure,
} from "@chakra-ui/react";
import {
  RiAlignBottom,
  RiAlignCenter,
  RiAlignItemBottomLine,
  RiAlignItemHorizontalCenterLine,
  RiAlignItemLeftLine,
  RiAlignItemRightLine,
  RiAlignItemTopLine,
  RiAlignItemVerticalCenterLine,
  RiAlignJustify,
  RiAlignLeft,
  RiAlignRight,
  RiAlignTop,
  RiAlignVertically,
  RiArrowRightLine,
  RiBold,
  RiBringForward,
  RiBringToFront,
  RiDeleteBin6Line,
  RiFileCopyLine,
  RiFontColor,
  RiGroupLine,
  RiImageAddLine,
  RiItalic,
  RiLineHeight,
  RiLink,
  RiListCheck,
  RiListOrdered,
  RiListUnordered,
  RiLock2Line,
  RiLockUnlockLine,
  RiMarkPenLine,
  RiSendBackward,
  RiSendToBack,
  RiShapesLine,
  RiStrikethrough,
  RiSubtractLine,
  RiTable2,
  RiText,
  RiUnderline,
  RiLayoutGridLine,
} from "react-icons/ri";
import { HiChevronDown } from "react-icons/hi2";
import { SLIDE_FONTS, fontByFamily, loadFont } from "../fonts";
import { SHAPE_LABELS, SHAPE_PATHS } from "../render/shapes";
import { ShapeKind, SlideElement, TextAlign, TextStyle } from "../types";
import ColorPicker from "./ColorPicker";
import { useEditor } from "./context";
import { TextPreset, hasText, newLine, newShape, newTable, newText } from "./factory";

const keep = (e: React.MouseEvent) => e.preventDefault();

export const TBtn = ({ label, icon, onClick, active, disabled }: { label: string; icon: React.ReactElement; onClick?: () => void; active?: boolean; disabled?: boolean }) => (
  <Tooltip label={label} openDelay={350} fontSize="xs" hasArrow>
    <IconButton
      aria-label={label}
      icon={icon}
      size="sm"
      variant="ghost"
      fontSize="18px"
      color={active ? "brand.700" : "ink.700"}
      bg={active ? "brand.50" : undefined}
      _hover={{ bg: active ? "brand.100" : "ink.100" }}
      isDisabled={disabled}
      onMouseDown={keep}
      onClick={onClick}
    />
  </Tooltip>
);

const Sep = () => <Divider orientation="vertical" h="22px" mx="1" borderColor="ink.200" />;

const ShapeIcon = ({ kind }: { kind: ShapeKind }) => {
  const path = SHAPE_PATHS[kind];
  return (
    <svg viewBox="0 0 100 100" width="28" height="28" preserveAspectRatio="none">
      {path ? (
        <path d={path} fill="currentColor" />
      ) : kind === "ellipse" ? (
        <ellipse cx="50" cy="50" rx="48" ry="48" fill="currentColor" />
      ) : (
        <rect x="2" y="14" width="96" height="72" rx={kind === "rounded" ? 20 : 0} fill="currentColor" />
      )}
    </svg>
  );
};

const SHAPES: ShapeKind[] = ["rect", "rounded", "ellipse", "triangle", "diamond", "pentagon", "hexagon", "star", "arrowRight", "arrowLeft", "chevron", "speech", "plus"];

const TablePicker = ({ onPick }: { onPick: (r: number, c: number) => void }) => {
  const [hover, setHover] = React.useState({ r: 3, c: 3 });
  return (
    <Box>
      <Text fontSize="xs" fontWeight={700} color="ink.600" mb="2">
        Table · {hover.r} × {hover.c}
      </Text>
      <SimpleGrid columns={8} spacing="3px" onMouseLeave={() => setHover({ r: 3, c: 3 })}>
        {Array.from({ length: 8 * 8 }).map((_, i) => {
          const r = Math.floor(i / 8) + 1;
          const c = (i % 8) + 1;
          const on = r <= hover.r && c <= hover.c;
          return (
            <Box
              key={i}
              w="18px"
              h="18px"
              borderRadius="3px"
              border="1px solid"
              borderColor={on ? "brand.400" : "ink.200"}
              bg={on ? "brand.100" : "white"}
              cursor="pointer"
              onMouseEnter={() => setHover({ r, c })}
              onClick={() => onPick(r, c)}
            />
          );
        })}
      </SimpleGrid>
    </Box>
  );
};

const hasRangeSelection = () => {
  const s = window.getSelection();
  return !!s && !s.isCollapsed && !!(s.anchorNode as HTMLElement | null)?.parentElement?.closest?.("[contenteditable='true']");
};

const exec = (cmd: string, value?: string) => {
  document.execCommand("styleWithCSS", false, "true");
  document.execCommand(cmd, false, value);
};

const Toolbar = () => {
  const ed = useEditor();
  const { selEls, theme, editingId, themeColors } = ed;
  const textEls = selEls.filter(hasText);
  const textStyle: TextStyle | undefined = textEls.map((e) => (e as any).style as TextStyle | undefined).find(Boolean);
  const editing = !!editingId;
  const [size, setSize] = React.useState("");
  const [link, setLink] = React.useState("https://");
  const shapesPop = useDisclosure();
  const tablePop = useDisclosure();
  React.useEffect(() => setSize(textStyle ? String(Math.round(textStyle.fontSize)) : ""), [textStyle?.fontSize]);

  const setStyle = (patch: Partial<TextStyle>, merge?: string) =>
    ed.updateSelected((el) => (hasText(el) && (el as any).style ? ({ ...el, style: { ...(el as any).style, ...patch } } as SlideElement) : el), merge);

  /** Inline formatting while typing applies to the highlighted words; otherwise to the whole box. */
  const toggle = (key: "bold" | "italic" | "underline" | "strike", cmd: string) => {
    if (editing && hasRangeSelection()) exec(cmd);
    else setStyle({ [key]: !textStyle?.[key] } as Partial<TextStyle>);
  };

  const color = (c: string) => {
    if (editing && hasRangeSelection()) exec("foreColor", c);
    else setStyle({ color: c });
  };

  const applySize = (n: number) => {
    if (!n || n < 6) return;
    setStyle({ fontSize: Math.min(400, n) }, "font-size");
  };

  const insertText = (p: TextPreset) => ed.insert(newText(theme, p));

  return (
    <Flex align="center" gap="0.5" px="3" py="1.5" bg="white" borderBottom="1px solid" borderColor="ink.100" wrap="wrap" minH="48px" onMouseDown={(e) => (e.target as HTMLElement).tagName !== "INPUT" && keep(e)}>
      {/* Insert */}
      <Menu isLazy>
        <Tooltip label="Add a text box" openDelay={350} fontSize="xs">
          <MenuButton as={Button} size="sm" variant="ghost" leftIcon={<RiText />} rightIcon={<HiChevronDown />} onMouseDown={keep} fontWeight={600}>
            Text
          </MenuButton>
        </Tooltip>
        <MenuList fontSize="sm" zIndex={20}>
          <MenuItem onClick={() => insertText("title")} fontSize="xl" fontWeight={800}>
            Title
          </MenuItem>
          <MenuItem onClick={() => insertText("heading")} fontSize="lg" fontWeight={700}>
            Heading
          </MenuItem>
          <MenuItem onClick={() => insertText("body")}>Body text</MenuItem>
          <MenuItem onClick={() => insertText("list")} icon={<RiListUnordered />}>
            Bulleted list
          </MenuItem>
          <MenuItem onClick={() => insertText("caption")} fontSize="xs" color="ink.500">
            Caption
          </MenuItem>
        </MenuList>
      </Menu>
      <Popover placement="bottom-start" isLazy isOpen={shapesPop.isOpen} onOpen={shapesPop.onOpen} onClose={shapesPop.onClose}>
        <PopoverTrigger>
          <Button size="sm" variant="ghost" leftIcon={<RiShapesLine />} rightIcon={<HiChevronDown />} onMouseDown={keep} fontWeight={600}>
            Shapes
          </Button>
        </PopoverTrigger>
        <PopoverContent w="260px" borderRadius="xl" boxShadow="xl" zIndex={20}>
          <PopoverBody p="3" onClick={(e) => (e.target as HTMLElement).closest("button") && shapesPop.onClose()}>
            <Text fontSize="xs" fontWeight={700} color="ink.500" mb="2">
              Shapes
            </Text>
            <SimpleGrid columns={5} spacing="1.5" color="brand.500">
              {SHAPES.map((k) => (
                <Tooltip key={k} label={SHAPE_LABELS[k]} fontSize="xs" openDelay={300}>
                  <Flex as="button" type="button" h="42px" align="center" justify="center" borderRadius="8px" _hover={{ bg: "brand.50" }} onClick={() => ed.insert(newShape(theme, k))}>
                    <ShapeIcon kind={k} />
                  </Flex>
                </Tooltip>
              ))}
            </SimpleGrid>
            <Text fontSize="xs" fontWeight={700} color="ink.500" mt="3" mb="2">
              Lines
            </Text>
            <HStack spacing="1.5">
              <Button size="sm" variant="outline" leftIcon={<RiSubtractLine />} onClick={() => ed.insert(newLine(theme, false))}>
                Line
              </Button>
              <Button size="sm" variant="outline" leftIcon={<RiArrowRightLine />} onClick={() => ed.insert(newLine(theme, true))}>
                Arrow
              </Button>
              <Button size="sm" variant="outline" onClick={() => ed.insert(newLine(theme, false, true))}>
                - - -
              </Button>
            </HStack>
          </PopoverBody>
        </PopoverContent>
      </Popover>
      <Button size="sm" variant="ghost" leftIcon={<RiImageAddLine />} onMouseDown={keep} onClick={() => ed.pickImage()} fontWeight={600}>
        Image
      </Button>
      <Popover placement="bottom-start" isLazy isOpen={tablePop.isOpen} onOpen={tablePop.onOpen} onClose={tablePop.onClose}>
        <PopoverTrigger>
          <Button size="sm" variant="ghost" leftIcon={<RiTable2 />} rightIcon={<HiChevronDown />} onMouseDown={keep} fontWeight={600}>
            Table
          </Button>
        </PopoverTrigger>
        <PopoverContent w="auto" borderRadius="xl" boxShadow="xl" zIndex={20}>
          <PopoverBody p="3">
            <TablePicker
              onPick={(r, c) => {
                tablePop.onClose();
                ed.insert(newTable(theme, r, c));
              }}
            />
          </PopoverBody>
        </PopoverContent>
      </Popover>

      {/* Text formatting */}
      {textStyle && (
        <>
          <Sep />
          <Menu isLazy onOpen={() => SLIDE_FONTS.forEach((f) => loadFont(f.family))}>
            <MenuButton as={Button} size="sm" variant="outline" w="168px" rightIcon={<HiChevronDown />} onMouseDown={keep} fontWeight={500} textAlign="left" fontFamily={textStyle.fontFamily}>
              <Text as="span" noOfLines={1}>
                {fontByFamily(textStyle.fontFamily)?.name ?? "Font"}
              </Text>
            </MenuButton>
            <MenuList maxH="420px" overflowY="auto" zIndex={20}>
              {(["Sans serif", "Serif", "Display", "Handwriting"] as const).map((cat) => (
                <MenuGroup key={cat} title={cat} fontSize="xs" color="ink.500">
                  {SLIDE_FONTS.filter((f) => f.category === cat).map((f) => (
                    <MenuItem key={f.name} fontFamily={f.family} fontSize="md" bg={f.family === textStyle.fontFamily ? "brand.50" : undefined} onClick={() => setStyle({ fontFamily: f.family })}>
                      {f.name}
                    </MenuItem>
                  ))}
                </MenuGroup>
              ))}
            </MenuList>
          </Menu>
          <HStack spacing="0" border="1px solid" borderColor="ink.200" borderRadius="md" h="32px" ml="1">
            <IconButton aria-label="Smaller text" size="sm" variant="ghost" h="30px" minW="26px" icon={<Text fontWeight={700}>−</Text>} onMouseDown={keep} onClick={() => applySize(Math.round(textStyle.fontSize) - 2)} />
            <Input
              value={size}
              onChange={(e) => setSize(e.target.value.replace(/[^0-9]/g, ""))}
              onBlur={() => applySize(Number(size))}
              onKeyDown={(e) => e.key === "Enter" && applySize(Number(size))}
              w="44px"
              h="30px"
              size="sm"
              textAlign="center"
              border="none"
              px="0"
              aria-label="Text size"
            />
            <IconButton aria-label="Bigger text" size="sm" variant="ghost" h="30px" minW="26px" icon={<Text fontWeight={700}>+</Text>} onMouseDown={keep} onClick={() => applySize(Math.round(textStyle.fontSize) + 2)} />
          </HStack>
          <TBtn label="Bold (Ctrl+B)" icon={<RiBold />} active={!!textStyle.bold || (textStyle.weight ?? 400) >= 700} onClick={() => (editing && hasRangeSelection() ? exec("bold") : setStyle({ bold: !(textStyle.bold || (textStyle.weight ?? 400) >= 700), weight: textStyle.bold || (textStyle.weight ?? 400) >= 700 ? 400 : textStyle.weight }))} />
          <TBtn label="Italic (Ctrl+I)" icon={<RiItalic />} active={!!textStyle.italic} onClick={() => toggle("italic", "italic")} />
          <TBtn label="Underline (Ctrl+U)" icon={<RiUnderline />} active={!!textStyle.underline} onClick={() => toggle("underline", "underline")} />
          <TBtn label="Strikethrough" icon={<RiStrikethrough />} active={!!textStyle.strike} onClick={() => toggle("strike", "strikeThrough")} />
          <ColorPicker value={textStyle.color} onChange={color} themeColors={themeColors} label="Text colour">
            <Box>
              <Tooltip label="Text colour" openDelay={350} fontSize="xs">
                <IconButton
                  aria-label="Text colour"
                  size="sm"
                  variant="ghost"
                  onMouseDown={keep}
                  icon={
                    <Flex direction="column" align="center" gap="1px">
                      <RiFontColor size="16" />
                      <Box w="16px" h="3px" borderRadius="2px" bg={textStyle.color} border="1px solid rgba(0,0,0,0.1)" />
                    </Flex>
                  }
                />
              </Tooltip>
            </Box>
          </ColorPicker>
          {editing && (
            <ColorPicker onChange={(c) => exec("hiliteColor", c)} themeColors={["#FEF08A", "#BBF7D0", "#BFDBFE", "#FBCFE8", "#FED7AA"]} label="Highlight">
              <Box>
                <TBtn label="Highlight the selected words" icon={<RiMarkPenLine />} />
              </Box>
            </ColorPicker>
          )}
          <Menu isLazy>
            <Tooltip label="Alignment" openDelay={350} fontSize="xs">
              <MenuButton as={IconButton} aria-label="Alignment" size="sm" variant="ghost" fontSize="18px" onMouseDown={keep} icon={{ left: <RiAlignLeft />, center: <RiAlignCenter />, right: <RiAlignRight />, justify: <RiAlignJustify /> }[textStyle.align]} />
            </Tooltip>
            <MenuList fontSize="sm" zIndex={20}>
              {(
                [
                  ["left", "Align left", <RiAlignLeft key="l" />],
                  ["center", "Centre", <RiAlignCenter key="c" />],
                  ["right", "Align right", <RiAlignRight key="r" />],
                  ["justify", "Justify", <RiAlignJustify key="j" />],
                ] as [TextAlign, string, React.ReactElement][]
              ).map(([a, l, i]) => (
                <MenuItem key={a} icon={i} onClick={() => setStyle({ align: a })} fontWeight={textStyle.align === a ? 700 : 400}>
                  {l}
                </MenuItem>
              ))}
              <MenuDivider />
              <MenuItem icon={<RiAlignTop />} onClick={() => setStyle({ valign: "top" })} fontWeight={textStyle.valign === "top" ? 700 : 400}>
                Top
              </MenuItem>
              <MenuItem icon={<RiAlignVertically />} onClick={() => setStyle({ valign: "middle" })} fontWeight={textStyle.valign === "middle" ? 700 : 400}>
                Middle
              </MenuItem>
              <MenuItem icon={<RiAlignBottom />} onClick={() => setStyle({ valign: "bottom" })} fontWeight={textStyle.valign === "bottom" ? 700 : 400}>
                Bottom
              </MenuItem>
            </MenuList>
          </Menu>
          <TBtn label="Bulleted list" icon={<RiListUnordered />} active={textStyle.list === "bullet"} onClick={() => setStyle({ list: textStyle.list === "bullet" ? "none" : "bullet" })} />
          <TBtn label="Numbered list" icon={<RiListOrdered />} active={textStyle.list === "number"} onClick={() => setStyle({ list: textStyle.list === "number" ? "none" : "number" })} />
          <TBtn label="Checklist" icon={<RiListCheck />} active={textStyle.list === "check"} onClick={() => setStyle({ list: textStyle.list === "check" ? "none" : "check" })} />
          <Menu isLazy>
            <Tooltip label="Line spacing" openDelay={350} fontSize="xs">
              <MenuButton as={IconButton} aria-label="Line spacing" size="sm" variant="ghost" fontSize="18px" icon={<RiLineHeight />} onMouseDown={keep} />
            </Tooltip>
            <MenuList fontSize="sm" minW="120px" zIndex={20}>
              {[1, 1.15, 1.3, 1.5, 1.8, 2].map((v) => (
                <MenuItem key={v} onClick={() => setStyle({ lineHeight: v })} fontWeight={Math.abs(textStyle.lineHeight - v) < 0.01 ? 700 : 400}>
                  {v.toFixed(v % 1 ? 2 : 1).replace(/0$/, "")}
                </MenuItem>
              ))}
            </MenuList>
          </Menu>
          <Tooltip label="Capital letters" openDelay={350} fontSize="xs">
            <Button size="sm" variant="ghost" px="2" fontWeight={800} fontSize="13px" color={textStyle.uppercase ? "brand.700" : "ink.700"} bg={textStyle.uppercase ? "brand.50" : undefined} onMouseDown={keep} onClick={() => setStyle({ uppercase: !textStyle.uppercase })}>
              Aa
            </Button>
          </Tooltip>
          {editing && (
            <Popover placement="bottom" isLazy>
              <PopoverTrigger>
                <Box>
                  <TBtn label="Add a link to the selected words" icon={<RiLink />} />
                </Box>
              </PopoverTrigger>
              <PopoverContent w="300px" zIndex={20} onMouseDown={(e) => (e.target as HTMLElement).tagName !== "INPUT" && keep(e)}>
                <PopoverBody>
                  <Text fontSize="xs" color="ink.500" mb="2">
                    Highlight words first, then paste a web address.
                  </Text>
                  <Flex gap="2">
                    <Input size="sm" value={link} onChange={(e) => setLink(e.target.value)} />
                    <Button size="sm" colorScheme="brand" onMouseDown={keep} onClick={() => /^https?:\/\/.+/.test(link) && exec("createLink", link)}>
                      Add
                    </Button>
                  </Flex>
                </PopoverBody>
              </PopoverContent>
            </Popover>
          )}
        </>
      )}

      <Box flex="1" />

      {/* Arrange */}
      {selEls.length > 0 && (
        <HStack spacing="0.5">
          <Menu isLazy>
            <Tooltip label="Layer order" openDelay={350} fontSize="xs">
              <MenuButton as={Button} size="sm" variant="ghost" leftIcon={<RiBringToFront />} rightIcon={<HiChevronDown />} onMouseDown={keep} fontWeight={600}>
                Arrange
              </MenuButton>
            </Tooltip>
            <MenuList fontSize="sm" zIndex={20}>
              <MenuItem icon={<RiBringToFront />} command="Ctrl+Shift+]" onClick={() => ed.arrange("front")}>
                Bring to front
              </MenuItem>
              <MenuItem icon={<RiBringForward />} command="Ctrl+]" onClick={() => ed.arrange("forward")}>
                Bring forward
              </MenuItem>
              <MenuItem icon={<RiSendBackward />} command="Ctrl+[" onClick={() => ed.arrange("backward")}>
                Send backward
              </MenuItem>
              <MenuItem icon={<RiSendToBack />} command="Ctrl+Shift+[" onClick={() => ed.arrange("back")}>
                Send to back
              </MenuItem>
            </MenuList>
          </Menu>
          <Menu isLazy>
            <Tooltip label={selEls.length > 1 ? "Line up the selected items" : "Position on the slide"} openDelay={350} fontSize="xs">
              <MenuButton as={Button} size="sm" variant="ghost" leftIcon={<RiLayoutGridLine />} rightIcon={<HiChevronDown />} onMouseDown={keep} fontWeight={600}>
                Align
              </MenuButton>
            </Tooltip>
            <MenuList fontSize="sm" zIndex={20}>
              <MenuItem icon={<RiAlignItemLeftLine />} onClick={() => ed.align("left")}>
                Left
              </MenuItem>
              <MenuItem icon={<RiAlignItemHorizontalCenterLine />} onClick={() => ed.align("center")}>
                Centre
              </MenuItem>
              <MenuItem icon={<RiAlignItemRightLine />} onClick={() => ed.align("right")}>
                Right
              </MenuItem>
              <MenuDivider />
              <MenuItem icon={<RiAlignItemTopLine />} onClick={() => ed.align("top")}>
                Top
              </MenuItem>
              <MenuItem icon={<RiAlignItemVerticalCenterLine />} onClick={() => ed.align("middle")}>
                Middle
              </MenuItem>
              <MenuItem icon={<RiAlignItemBottomLine />} onClick={() => ed.align("bottom")}>
                Bottom
              </MenuItem>
              {selEls.length > 2 && (
                <>
                  <MenuDivider />
                  <MenuItem onClick={() => ed.align("distributeH")}>Space evenly across</MenuItem>
                  <MenuItem onClick={() => ed.align("distributeV")}>Space evenly down</MenuItem>
                </>
              )}
            </MenuList>
          </Menu>
          {selEls.length > 1 && !selEls.every((e) => e.groupId && e.groupId === selEls[0].groupId) ? (
            <TBtn label="Group (Ctrl+G)" icon={<RiGroupLine />} onClick={ed.group} />
          ) : selEls.some((e) => e.groupId) ? (
            <TBtn label="Ungroup (Ctrl+Shift+G)" icon={<RiGroupLine />} active onClick={ed.ungroup} />
          ) : null}
          <TBtn label={selEls.every((e) => e.locked) ? "Unlock" : "Lock in place"} icon={selEls.every((e) => e.locked) ? <RiLock2Line /> : <RiLockUnlockLine />} active={selEls.every((e) => e.locked)} onClick={ed.toggleLock} />
          <TBtn label="Duplicate (Ctrl+D)" icon={<RiFileCopyLine />} onClick={ed.duplicate} />
          <TBtn label="Delete (Del)" icon={<RiDeleteBin6Line />} onClick={ed.remove} />
        </HStack>
      )}
    </Flex>
  );
};

export default Toolbar;
