import React from "react";
import {
  Badge,
  Box,
  Button,
  Circle,
  Flex,
  Heading,
  Icon,
  Modal,
  ModalBody,
  ModalCloseButton,
  ModalContent,
  ModalFooter,
  ModalHeader,
  ModalOverlay,
  SimpleGrid,
  Text,
} from "@chakra-ui/react";
import { HiOutlineSparkles, HiOutlineSquare2Stack, HiPlus } from "react-icons/hi2";
import { CreateLessonFormStepsType, LessonTemplateType, SlideItem } from "../../../types";
import { CreateLessonFormContext } from "../context/CreateLessonFormContext";
import CanvasSlideView from "../deck/render/CanvasSlideView";
import LayoutPicker from "../deck/editor/LayoutPicker";
import { THEMES, Theme, buildSlide, starterDeck } from "../deck/templates";
import AiGenerateModal from "./AiGenerateModal";

const ThemeCard = ({ theme, onUse, onPreview }: { theme: Theme; onUse: () => void; onPreview: () => void }) => {
  const cover = React.useMemo(() => buildSlide(theme.id, "title"), [theme.id]);
  const strip = React.useMemo(() => (["bullets", "threePoints", "textImage"] as const).map((l) => buildSlide(theme.id, l)), [theme.id]);
  return (
    <Box role="group" bg="white" borderRadius="2xl" border="1px solid" borderColor="ink.100" boxShadow="card" overflow="hidden" transition="all 0.15s" _hover={{ borderColor: "brand.300", boxShadow: "lg", transform: "translateY(-2px)" }}>
      <Box position="relative" cursor="pointer" onClick={onUse}>
        <Box pointerEvents="none">
          <CanvasSlideView slide={cover} />
        </Box>
        <Flex position="absolute" inset="0" align="center" justify="center" gap="2" bg="blackAlpha.400" opacity={0} _groupHover={{ opacity: 1 }} transition="opacity 0.15s">
          <Button size="sm" colorScheme="brand" onClick={(e) => (e.stopPropagation(), onUse())}>
            Use this design
          </Button>
          <Button size="sm" bg="white" onClick={(e) => (e.stopPropagation(), onPreview())}>
            See all layouts
          </Button>
        </Flex>
      </Box>
      <SimpleGrid columns={3} spacing="1.5" px="3" pt="3" pointerEvents="none">
        {strip.map((s) => (
          <Box key={s.id} borderRadius="sm" overflow="hidden" border="1px solid" borderColor="ink.100">
            <CanvasSlideView slide={s} editor />
          </Box>
        ))}
      </SimpleGrid>
      <Box px="4" py="3">
        <Text fontWeight={800} color="ink.900">
          {theme.name}
        </Text>
        <Text fontSize="sm" color="ink.500" noOfLines={1}>
          {theme.description}
        </Text>
      </Box>
    </Box>
  );
};

const LessonTemplate: React.FC = () => {
  const { updateCreateLessonFormValues } = React.useContext(CreateLessonFormContext);
  const [preview, setPreview] = React.useState<Theme | null>(null);
  const [aiOpen, setAiOpen] = React.useState(false);
  const galleryRef = React.useRef<HTMLDivElement>(null);

  const start = (themeId: string) =>
    updateCreateLessonFormValues({
      template: LessonTemplateType.Slide,
      content: starterDeck(themeId) as unknown as SlideItem[],
      activeStep: CreateLessonFormStepsType.FormInfo,
      hasFormStarted: true,
    });

  const options = [
    {
      icon: HiPlus,
      soon: false,
      title: "Blank canvas",
      text: "Start with an empty slide and design it your way.",
      onClick: () => start("blank"),
    },
    {
      icon: HiOutlineSquare2Stack,
      soon: false,
      title: "Start from a design",
      text: "Pick one of our professional templates below.",
      onClick: () => galleryRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }),
    },
    {
      icon: HiOutlineSparkles,
      title: "Generate with AI",
      text: "Turn a topic, your notes, a PDF or a Word document into slides.",
      onClick: () => setAiOpen(true),
      soon: false,
    },
  ];

  return (
    <Box maxW="1240px" mx="auto" py={{ base: 2, md: 4 }}>
      <Heading fontSize={{ base: "2xl", md: "3xl" }} color="ink.900">
        Create a lesson
      </Heading>
      <Text color="ink.500" mt="1">
        Choose how to start. You can change every slide, colour and font later.
      </Text>

      <SimpleGrid columns={{ base: 1, md: 3 }} spacing="4" mt="6">
        {options.map((o) => (
          <Flex
            key={o.title}
            as="button"
            type="button"
            onClick={o.onClick}
            disabled={o.soon}
            textAlign="left"
            gap="4"
            align="flex-start"
            p="5"
            bg="white"
            borderRadius="2xl"
            border="1px solid"
            borderColor="ink.100"
            boxShadow="card"
            cursor={o.soon ? "default" : "pointer"}
            opacity={o.soon ? 0.75 : 1}
            transition="all 0.15s"
            _hover={o.soon ? undefined : { borderColor: "brand.300", transform: "translateY(-2px)", boxShadow: "lg" }}
          >
            <Circle size="48px" bg="brand.50" color="brand.600" flexShrink={0}>
              <Icon as={o.icon} boxSize={6} />
            </Circle>
            <Box>
              <Flex align="center" gap="2">
                <Text fontWeight={800} color="ink.900">
                  {o.title}
                </Text>
                {o.soon && (
                  <Badge colorScheme="purple" textTransform="none" borderRadius="md">
                    Coming soon
                  </Badge>
                )}
              </Flex>
              <Text fontSize="sm" color="ink.500" mt="0.5">
                {o.text}
              </Text>
            </Box>
          </Flex>
        ))}
      </SimpleGrid>

      <Box ref={galleryRef} pt="10" scrollMarginTop="20px">
        <Heading fontSize="xl" color="ink.900">
          Designs
        </Heading>
        <Text color="ink.500" fontSize="sm" mt="1" mb="5">
          Each design comes with {15} ready-made slide layouts: title, bullets, columns, pictures, steps, comparisons, tables and more.
        </Text>
        <SimpleGrid columns={{ base: 1, sm: 2, xl: 3 }} spacing="5">
          {THEMES.map((t) => (
            <ThemeCard key={t.id} theme={t} onUse={() => start(t.id)} onPreview={() => setPreview(t)} />
          ))}
        </SimpleGrid>
      </Box>

      <AiGenerateModal isOpen={aiOpen} onClose={() => setAiOpen(false)} />

      <Modal isOpen={!!preview} onClose={() => setPreview(null)} size="5xl" scrollBehavior="inside" isCentered>
        <ModalOverlay />
        <ModalContent borderRadius="2xl" mx="4">
          <ModalHeader>
            {preview?.name}
            <Text fontSize="sm" fontWeight={400} color="ink.500">
              {preview?.description}
            </Text>
          </ModalHeader>
          <ModalCloseButton />
          <ModalBody>{preview && <LayoutPicker themeId={preview.id} onPick={() => start(preview.id)} columns={3} />}</ModalBody>
          <ModalFooter gap="3">
            <Button variant="ghost" onClick={() => setPreview(null)}>
              Back
            </Button>
            <Button colorScheme="brand" onClick={() => preview && start(preview.id)}>
              Use this design
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>
    </Box>
  );
};

export default LessonTemplate;
