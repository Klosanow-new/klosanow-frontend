import React from "react";
import {
  Box,
  Button,
  Flex,
  IconButton,
  Menu,
  MenuButton,
  MenuItem,
  MenuList,
  Popover,
  PopoverArrow,
  PopoverBody,
  PopoverContent,
  PopoverHeader,
  PopoverTrigger,
  Text,
  useDisclosure,
} from "@chakra-ui/react";
import { RiAddLine, RiDeleteBin6Line, RiFileCopyLine, RiMore2Fill, RiArrowUpLine, RiArrowDownLine } from "react-icons/ri";
import CanvasSlideView from "../render/CanvasSlideView";
import { LayoutId } from "../templates";
import { CanvasSlide } from "../types";
import LayoutPicker from "./LayoutPicker";

interface Props {
  slides: CanvasSlide[];
  current: number;
  onSelect: (i: number) => void;
  onAdd: (layout: LayoutId) => void;
  onDuplicate: (i: number) => void;
  onDelete: (i: number) => void;
  onMove: (from: number, to: number) => void;
}

const Thumb = React.memo(({ slide }: { slide: CanvasSlide }) => (
  <Box pointerEvents="none">
    <CanvasSlideView slide={slide} />
  </Box>
));

const SlideList = ({ slides, current, onSelect, onAdd, onDuplicate, onDelete, onMove }: Props) => {
  const [drag, setDrag] = React.useState<number | null>(null);
  const [over, setOver] = React.useState<number | null>(null);
  const picker = useDisclosure();
  const listRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    listRef.current?.querySelector(`[data-slide="${current}"]`)?.scrollIntoView({ block: "nearest" });
  }, [current]);

  return (
    <Flex direction="column" w="196px" flexShrink={0} bg="white" borderRight="1px solid" borderColor="ink.100" h="full">
      <Box ref={listRef} flex="1" overflowY="auto" overflowX="hidden" px="3" py="3">
        {slides.map((s, i) => (
          <Box key={s.id} data-slide={i}>
            {over === i && drag !== null && drag !== i && drag !== i - 1 && <Box h="3px" bg="brand.500" borderRadius="full" mb="1.5" />}
            <Flex
              gap="2"
              mb="3"
              role="group"
              draggable
              onDragStart={(e) => {
                setDrag(i);
                e.dataTransfer.effectAllowed = "move";
              }}
              onDragOver={(e) => {
                e.preventDefault();
                setOver(i);
              }}
              onDragEnd={() => {
                setDrag(null);
                setOver(null);
              }}
              onDrop={(e) => {
                e.preventDefault();
                if (drag !== null && drag !== i) onMove(drag, drag < i ? i - 1 : i);
                setDrag(null);
                setOver(null);
              }}
              opacity={drag === i ? 0.4 : 1}
            >
              <Text fontSize="xs" color={i === current ? "brand.600" : "ink.400"} fontWeight={700} w="16px" textAlign="right" pt="1">
                {i + 1}
              </Text>
              <Box flex="1" position="relative">
                <Box
                  borderRadius="md"
                  overflow="hidden"
                  cursor="pointer"
                  border="2px solid"
                  borderColor={i === current ? "brand.500" : "transparent"}
                  boxShadow={i === current ? "0 0 0 3px var(--chakra-colors-brand-100)" : "0 0 0 1px rgba(15,23,42,0.12)"}
                  onClick={() => onSelect(i)}
                >
                  <Thumb slide={s} />
                </Box>
                <Menu isLazy placement="right-start">
                  <MenuButton
                    as={IconButton}
                    aria-label="Slide options"
                    icon={<RiMore2Fill />}
                    size="xs"
                    position="absolute"
                    top="1"
                    right="1"
                    bg="whiteAlpha.900"
                    boxShadow="sm"
                    opacity={0}
                    _groupHover={{ opacity: 1 }}
                    _expanded={{ opacity: 1 }}
                  />
                  <MenuList fontSize="sm" zIndex={20}>
                    <MenuItem icon={<RiFileCopyLine />} onClick={() => onDuplicate(i)}>
                      Duplicate slide
                    </MenuItem>
                    <MenuItem icon={<RiArrowUpLine />} isDisabled={i === 0} onClick={() => onMove(i, i - 1)}>
                      Move up
                    </MenuItem>
                    <MenuItem icon={<RiArrowDownLine />} isDisabled={i === slides.length - 1} onClick={() => onMove(i, i + 1)}>
                      Move down
                    </MenuItem>
                    <MenuItem icon={<RiDeleteBin6Line />} color="red.600" isDisabled={slides.length < 2} onClick={() => onDelete(i)}>
                      Delete slide
                    </MenuItem>
                  </MenuList>
                </Menu>
              </Box>
            </Flex>
          </Box>
        ))}
      </Box>
      <Box p="3" borderTop="1px solid" borderColor="ink.100">
        <Popover isOpen={picker.isOpen} onOpen={picker.onOpen} onClose={picker.onClose} placement="right-end" isLazy>
          <PopoverTrigger>
            <Button w="full" colorScheme="brand" leftIcon={<RiAddLine />} size="sm">
              New slide
            </Button>
          </PopoverTrigger>
          <PopoverContent w="560px" maxH="78vh" overflowY="auto" borderRadius="xl" boxShadow="2xl" zIndex={20}>
            <PopoverArrow />
            <PopoverHeader fontWeight={800} borderBottomWidth="1px">
              Choose a layout
            </PopoverHeader>
            <PopoverBody p="4">
              <LayoutPicker
                themeId={slides[current]?.themeId ?? "klosanow"}
                onPick={(l) => {
                  picker.onClose();
                  onAdd(l);
                }}
              />
            </PopoverBody>
          </PopoverContent>
        </Popover>
      </Box>
    </Flex>
  );
};

export default SlideList;
