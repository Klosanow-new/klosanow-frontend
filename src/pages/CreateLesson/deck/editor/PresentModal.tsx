import React from "react";
import { Box, Flex, IconButton, Modal, ModalContent, ModalOverlay, Text } from "@chakra-ui/react";
import { RiArrowLeftSLine, RiArrowRightSLine, RiCloseLine } from "react-icons/ri";
import CanvasSlideView from "../render/CanvasSlideView";
import { CanvasSlide } from "../types";

/** Full-screen preview: arrows, space or click to move, Esc to leave. */
const PresentModal = ({ slides, start, isOpen, onClose }: { slides: CanvasSlide[]; start: number; isOpen: boolean; onClose: () => void }) => {
  const [i, setI] = React.useState(start);
  React.useEffect(() => {
    if (isOpen) setI(start);
  }, [isOpen, start]);

  React.useEffect(() => {
    if (!isOpen) return;
    const key = (e: KeyboardEvent) => {
      if (["ArrowRight", "ArrowDown", "PageDown", " ", "Enter"].includes(e.key)) setI((n) => Math.min(slides.length - 1, n + 1));
      if (["ArrowLeft", "ArrowUp", "PageUp", "Backspace"].includes(e.key)) setI((n) => Math.max(0, n - 1));
    };
    window.addEventListener("keydown", key);
    document.documentElement.requestFullscreen?.().catch(() => undefined);
    return () => {
      window.removeEventListener("keydown", key);
      if (document.fullscreenElement) document.exitFullscreen?.().catch(() => undefined);
    };
  }, [isOpen, slides.length]);

  const slide = slides[i];
  return (
    <Modal isOpen={isOpen} onClose={onClose} size="full">
      <ModalOverlay bg="black" />
      <ModalContent bg="black" m="0" borderRadius="0" role="group">
        <Flex h="100vh" align="center" justify="center" onClick={() => setI((n) => Math.min(slides.length - 1, n + 1))}>
          {slide && (
            <Box w="min(100vw, calc(100vh * 16 / 9))">
              <CanvasSlideView slide={slide} />
            </Box>
          )}
        </Flex>
        <Flex position="fixed" bottom="4" left="50%" transform="translateX(-50%)" align="center" gap="2" bg="blackAlpha.700" color="white" px="2" py="1" borderRadius="full" opacity={0.15} _groupHover={{ opacity: 1 }} transition="opacity 0.2s">
          <IconButton aria-label="Previous slide" icon={<RiArrowLeftSLine />} size="sm" variant="ghost" color="white" _hover={{ bg: "whiteAlpha.200" }} onClick={() => setI((n) => Math.max(0, n - 1))} />
          <Text fontSize="sm" minW="60px" textAlign="center">
            {i + 1} / {slides.length}
          </Text>
          <IconButton aria-label="Next slide" icon={<RiArrowRightSLine />} size="sm" variant="ghost" color="white" _hover={{ bg: "whiteAlpha.200" }} onClick={() => setI((n) => Math.min(slides.length - 1, n + 1))} />
          <IconButton aria-label="Close preview" icon={<RiCloseLine />} size="sm" variant="ghost" color="white" _hover={{ bg: "whiteAlpha.200" }} onClick={onClose} />
        </Flex>
      </ModalContent>
    </Modal>
  );
};

export default PresentModal;
