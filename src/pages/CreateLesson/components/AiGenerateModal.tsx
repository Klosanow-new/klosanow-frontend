import React from "react";
import {
  Alert,
  AlertDescription,
  AlertIcon,
  Box,
  Button,
  Circle,
  Flex,
  FormControl,
  FormLabel,
  Icon,
  IconButton,
  Input,
  Modal,
  ModalBody,
  ModalCloseButton,
  ModalContent,
  ModalFooter,
  ModalHeader,
  ModalOverlay,
  Select,
  SimpleGrid,
  Slider,
  SliderFilledTrack,
  SliderThumb,
  SliderTrack,
  Spinner,
  Tab,
  TabList,
  Tabs,
  Text,
  Textarea,
  useToast,
} from "@chakra-ui/react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { HiCheck, HiOutlineCloudArrowUp, HiOutlineDocumentText, HiOutlineSparkles, HiXMark } from "react-icons/hi2";
import {
  AI_ACCEPTED_FILES,
  AI_CREDITS_KEY,
  AI_MAX_FILE_MB,
  creditCost,
  generateAiSlides,
  getAiCredits,
  quoteAiSlides,
} from "../../../api-endpoints/ai/apis";
import { CreateLessonFormStepsType, LessonTemplateType, SlideItem } from "../../../types";
import { CreateLessonFormContext } from "../context/CreateLessonFormContext";
import CanvasSlideView from "../deck/render/CanvasSlideView";
import { THEMES, buildSlide } from "../deck/templates";
import { aiToCanvas } from "../deck/aiDeck";

const AUDIENCES = [
  "Primary school pupils",
  "Junior secondary (JSS) students",
  "Senior secondary (SSS) students",
  "WAEC / NECO / JAMB candidates",
  "University students",
  "Working professionals",
  "General audience",
];

type Source = "topic" | "text" | "file";

const STAGES = ["Reading your material", "Planning the lesson", "Writing your slides", "Adding speaker notes", "Applying your design"];

const ThemeChoice = ({ id, name, selected, onSelect }: { id: string; name: string; selected: boolean; onSelect: () => void }) => {
  const cover = React.useMemo(() => buildSlide(id, "title"), [id]);
  return (
    <Box as="button" type="button" onClick={onSelect} textAlign="left" aria-pressed={selected}>
      <Box
        position="relative"
        borderRadius="lg"
        overflow="hidden"
        border="2px solid"
        borderColor={selected ? "brand.500" : "transparent"}
        boxShadow={selected ? "0 0 0 3px rgba(123, 88, 244, 0.25)" : "0 0 0 1px rgba(15, 23, 42, 0.08)"}
        transition="all 0.15s"
        _hover={{ borderColor: selected ? "brand.500" : "brand.200" }}
      >
        <Box pointerEvents="none">
          <CanvasSlideView slide={cover} editor />
        </Box>
        {selected && (
          <Circle size="22px" bg="brand.500" color="white" position="absolute" top="1.5" right="1.5">
            <Icon as={HiCheck} boxSize={3.5} />
          </Circle>
        )}
      </Box>
      <Text fontSize="xs" fontWeight={selected ? 800 : 600} color={selected ? "brand.700" : "ink.600"} mt="1">
        {name}
      </Text>
    </Box>
  );
};

const AiGenerateModal = ({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) => {
  const toast = useToast();
  const queryClient = useQueryClient();
  const { form_info, updateCreateLessonFormValues } = React.useContext(CreateLessonFormContext);
  const credits = useQuery({ queryKey: AI_CREDITS_KEY, queryFn: getAiCredits, enabled: isOpen, refetchOnWindowFocus: true });

  const [source, setSource] = React.useState<Source>("topic");
  const [topic, setTopic] = React.useState(form_info.title || "");
  const [audience, setAudience] = React.useState("");
  const [slideCount, setSlideCount] = React.useState(10);
  const [text, setText] = React.useState("");
  const [file, setFile] = React.useState<File | null>(null);
  const [fileChars, setFileChars] = React.useState<number | null>(null);
  const [checkingFile, setCheckingFile] = React.useState(false);
  const [instructions, setInstructions] = React.useState("");
  const [themeId, setThemeId] = React.useState(THEMES[0].id);
  const [busy, setBusy] = React.useState(false);
  const [stage, setStage] = React.useState(0);
  const [error, setError] = React.useState<string | null>(null);
  const fileInput = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    if (!busy) return;
    setStage(0);
    const timer = window.setInterval(() => setStage((s) => Math.min(s + 1, STAGES.length - 1)), 9000);
    return () => window.clearInterval(timer);
  }, [busy]);

  const balance = credits.data?.balance;
  const characters = source === "text" ? text.trim().length : source === "file" ? fileChars ?? 0 : 0;
  const cost = creditCost(slideCount, characters);
  const short = balance !== undefined && balance < cost;

  const missing =
    source === "topic" ? (topic.trim().length < 3 ? "Add the lesson topic." : null)
    : source === "text" ? (text.trim().length < 150 ? "Paste a paragraph or two of material (at least 150 characters)." : null)
    : !file ? "Choose a file." : checkingFile ? "Checking your file…" : fileChars === null ? "We couldn't read that file." : null;

  const pickFile = async (f: File | null) => {
    setError(null);
    setFile(f);
    setFileChars(null);
    if (!f) return;
    if (f.size > AI_MAX_FILE_MB * 1024 * 1024) {
      setError(`That file is larger than ${AI_MAX_FILE_MB} MB.`);
      setFile(null);
      return;
    }
    setCheckingFile(true);
    try {
      const quote = await quoteAiSlides({ file: f, slideCount });
      setFileChars(quote.characters);
    } catch (e: any) {
      setError(e?.response?.data?.message ?? "We couldn't read that file. Try a PDF with selectable text, or a Word or PowerPoint file.");
    } finally {
      setCheckingFile(false);
    }
  };

  const generate = async () => {
    setError(null);
    setBusy(true);
    try {
      const res = await generateAiSlides({
        topic: topic.trim() || undefined,
        audience: audience || undefined,
        instructions: instructions.trim() || undefined,
        slideCount,
        text: source === "text" ? text : undefined,
        file: source === "file" ? file : undefined,
        expectedCredits: cost,
      });
      queryClient.setQueryData(AI_CREDITS_KEY, (old: any) => (old ? { ...old, balance: res.balance } : old));
      queryClient.invalidateQueries({ queryKey: AI_CREDITS_KEY });

      const slides = aiToCanvas(res.slides, themeId);
      const first = res.slides[0];
      updateCreateLessonFormValues({
        template: LessonTemplateType.Slide,
        content: slides as unknown as SlideItem[],
        form_info: {
          ...form_info,
          title: form_info.title || topic.trim() || first?.title || "",
          description: form_info.description || first?.subtitle || "",
        },
        activeStep: CreateLessonFormStepsType.FormInfo,
        hasFormStarted: true,
      });
      toast({
        title: `Your ${res.slides.length} slides are ready`,
        description: `${res.creditsUsed} credits used · ${res.balance} left. Add your lesson details, then edit any slide.`,
        status: "success",
        duration: 6000,
        position: "top",
      });
      onClose();
    } catch (e: any) {
      const data = e?.response?.data;
      if (data?.code === "NOT_ENOUGH_CREDITS") queryClient.invalidateQueries({ queryKey: AI_CREDITS_KEY });
      setError(data?.message ?? (e?.code === "ECONNABORTED" ? "This is taking too long. Please try again with fewer slides or less material." : "Something went wrong. Please try again."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={busy ? () => {} : onClose} size="5xl" scrollBehavior="inside" isCentered closeOnOverlayClick={!busy}>
      <ModalOverlay backdropFilter="blur(2px)" />
      <ModalContent borderRadius="2xl" mx="4" overflow="hidden">
        <ModalHeader borderBottom="1px solid" borderColor="ink.100" pr="14">
          <Flex align="center" gap="3">
            <Circle size="40px" bg="brand.50" color="brand.600">
              <Icon as={HiOutlineSparkles} boxSize={5} />
            </Circle>
            <Box flex="1">
              <Text fontSize="lg" fontWeight={800} color="ink.900">
                Generate slides with AI
              </Text>
              <Text fontSize="sm" fontWeight={400} color="ink.500">
                Tell us what to teach. You can edit every slide afterwards.
              </Text>
            </Box>
            <Box textAlign="right" display={{ base: "none", sm: "block" }}>
              <Text fontSize="xs" color="ink.500" fontWeight={500}>
                Your credits
              </Text>
              <Text fontSize="lg" fontWeight={800} color="ink.900" lineHeight="1.1">
                {credits.isLoading ? <Spinner size="xs" /> : balance ?? "–"}
              </Text>
            </Box>
          </Flex>
        </ModalHeader>
        {!busy && <ModalCloseButton top="5" />}

        <ModalBody p="0">
          {busy ? (
            <Flex direction="column" align="center" justify="center" py="16" px="6" minH="420px" textAlign="center">
              <Spinner size="xl" thickness="4px" color="brand.500" speed="0.8s" />
              <Text fontSize="xl" fontWeight={800} color="ink.900" mt="6">
                Making your slides
              </Text>
              <Text color="ink.500" mt="1" maxW="420px">
                This usually takes under a minute, longer for big files. Please keep this window open.
              </Text>
              <Box mt="8" textAlign="left">
                {STAGES.map((s, i) => (
                  <Flex key={s} align="center" gap="3" py="1.5" color={i < stage ? "ink.700" : i === stage ? "ink.900" : "ink.300"}>
                    {i < stage ? (
                      <Circle size="20px" bg="green.500" color="white">
                        <Icon as={HiCheck} boxSize={3} />
                      </Circle>
                    ) : i === stage ? (
                      <Spinner size="sm" color="brand.500" />
                    ) : (
                      <Circle size="20px" border="2px solid" borderColor="ink.200" />
                    )}
                    <Text fontWeight={i === stage ? 700 : 500}>{s}</Text>
                  </Flex>
                ))}
              </Box>
            </Flex>
          ) : (
            <SimpleGrid columns={{ base: 1, lg: 5 }}>
              <Box gridColumn={{ lg: "span 3" }} p={{ base: 5, md: 6 }} borderRight={{ lg: "1px solid" }} borderColor={{ lg: "ink.100" }}>
                <FormControl>
                  <FormLabel fontWeight={700} color="ink.800">
                    Lesson topic
                  </FormLabel>
                  <Input value={topic} onChange={(e) => setTopic(e.target.value)} placeholder="e.g. Photosynthesis in green plants" maxLength={150} size="lg" />
                </FormControl>

                <SimpleGrid columns={{ base: 1, sm: 2 }} spacing="4" mt="5">
                  <FormControl>
                    <FormLabel fontWeight={700} color="ink.800">
                      Who is it for?
                    </FormLabel>
                    <Select value={audience} onChange={(e) => setAudience(e.target.value)} placeholder="Choose an audience">
                      {AUDIENCES.map((a) => (
                        <option key={a} value={a}>
                          {a}
                        </option>
                      ))}
                    </Select>
                  </FormControl>
                  <FormControl>
                    <FormLabel fontWeight={700} color="ink.800">
                      Number of slides: {slideCount}
                    </FormLabel>
                    <Slider min={3} max={25} value={slideCount} onChange={setSlideCount} focusThumbOnChange={false} mt="3">
                      <SliderTrack bg="ink.100">
                        <SliderFilledTrack bg="brand.500" />
                      </SliderTrack>
                      <SliderThumb boxSize={5} boxShadow="md" />
                    </Slider>
                  </FormControl>
                </SimpleGrid>

                <FormControl mt="6">
                  <FormLabel fontWeight={700} color="ink.800">
                    What should the AI use?
                  </FormLabel>
                  <Tabs
                    variant="soft-rounded"
                    colorScheme="brand"
                    size="sm"
                    index={["topic", "text", "file"].indexOf(source)}
                    onChange={(i) => (setError(null), setSource((["topic", "text", "file"] as Source[])[i]))}
                  >
                    <TabList gap="1" flexWrap="wrap">
                      <Tab>Just the topic</Tab>
                      <Tab>Paste text</Tab>
                      <Tab>Upload a file</Tab>
                    </TabList>
                  </Tabs>

                  <Box mt="3">
                    {source === "topic" && (
                      <Text fontSize="sm" color="ink.500" bg="ink.50" borderRadius="lg" p="3">
                        The AI writes the lesson from the topic. For the best results with your own syllabus or notes, paste text or upload a file.
                      </Text>
                    )}
                    {source === "text" && (
                      <>
                        <Textarea
                          value={text}
                          onChange={(e) => setText(e.target.value)}
                          placeholder="Paste your notes, a lesson plan, or a chapter from a textbook…"
                          minH="180px"
                          resize="vertical"
                        />
                        <Text fontSize="xs" color="ink.400" mt="1" textAlign="right">
                          {text.trim().length.toLocaleString()} characters
                        </Text>
                      </>
                    )}
                    {source === "file" && (
                      <>
                        <input ref={fileInput} type="file" accept={AI_ACCEPTED_FILES} hidden onChange={(e) => pickFile(e.target.files?.[0] ?? null)} />
                        {file ? (
                          <Flex align="center" gap="3" p="3" border="1px solid" borderColor="ink.100" borderRadius="lg">
                            <Circle size="40px" bg="brand.50" color="brand.600">
                              <Icon as={HiOutlineDocumentText} boxSize={5} />
                            </Circle>
                            <Box flex="1" minW="0">
                              <Text fontWeight={700} color="ink.800" noOfLines={1}>
                                {file.name}
                              </Text>
                              <Text fontSize="sm" color="ink.500">
                                {checkingFile ? "Checking file…" : fileChars !== null ? `${(file.size / 1024 / 1024).toFixed(1)} MB · ${fileChars.toLocaleString()} characters read` : "Couldn't read this file"}
                              </Text>
                            </Box>
                            {checkingFile ? (
                              <Spinner size="sm" color="brand.500" />
                            ) : (
                              <IconButton aria-label="Remove file" icon={<HiXMark />} size="sm" variant="ghost" onClick={() => (pickFile(null), fileInput.current && (fileInput.current.value = ""))} />
                            )}
                          </Flex>
                        ) : (
                          <Flex
                            as="button"
                            type="button"
                            w="100%"
                            direction="column"
                            align="center"
                            gap="2"
                            py="8"
                            border="2px dashed"
                            borderColor="ink.200"
                            borderRadius="xl"
                            color="ink.500"
                            transition="all 0.15s"
                            _hover={{ borderColor: "brand.300", bg: "brand.50", color: "brand.700" }}
                            onClick={() => fileInput.current?.click()}
                            onDragOver={(e: React.DragEvent) => e.preventDefault()}
                            onDrop={(e: React.DragEvent) => (e.preventDefault(), pickFile(e.dataTransfer.files?.[0] ?? null))}
                          >
                            <Icon as={HiOutlineCloudArrowUp} boxSize={8} />
                            <Text fontWeight={700}>Choose a file or drop it here</Text>
                            <Text fontSize="sm">PDF, Word, PowerPoint or text · up to {AI_MAX_FILE_MB} MB</Text>
                          </Flex>
                        )}
                      </>
                    )}
                  </Box>
                </FormControl>

                <FormControl mt="5">
                  <FormLabel fontWeight={700} color="ink.800">
                    Anything else? <Text as="span" fontWeight={400} color="ink.400">(optional)</Text>
                  </FormLabel>
                  <Textarea
                    value={instructions}
                    onChange={(e) => setInstructions(e.target.value)}
                    placeholder="e.g. Use Nigerian examples. Focus on the light reactions. End with three revision questions."
                    rows={2}
                    maxLength={600}
                  />
                </FormControl>
              </Box>

              <Box gridColumn={{ lg: "span 2" }} p={{ base: 5, md: 6 }} bg="ink.50">
                <Text fontWeight={700} color="ink.800" mb="3">
                  Design
                </Text>
                <SimpleGrid columns={2} spacing="3">
                  {THEMES.map((t) => (
                    <ThemeChoice key={t.id} id={t.id} name={t.name} selected={themeId === t.id} onSelect={() => setThemeId(t.id)} />
                  ))}
                </SimpleGrid>
                <Text fontSize="xs" color="ink.500" mt="3">
                  You can change colours and fonts later in the editor.
                </Text>
              </Box>
            </SimpleGrid>
          )}
        </ModalBody>

        {!busy && (
          <ModalFooter borderTop="1px solid" borderColor="ink.100" flexDirection="column" alignItems="stretch" gap="3">
            {(error || (short && !missing)) && (
              <Alert status={short ? "warning" : "error"} borderRadius="lg" fontSize="sm">
                <AlertIcon />
                <AlertDescription>
                  {error ??
                    `This needs ${cost} credits and you have ${balance}. Try fewer slides or buy more credits.`}
                </AlertDescription>
                {short && (
                  <Button as="a" href="/credits" target="_blank" rel="noopener" size="sm" colorScheme="brand" ml="auto" flexShrink={0}>
                    Buy credits
                  </Button>
                )}
              </Alert>
            )}
            {credits.data && !credits.data.available && (
              <Alert status="info" borderRadius="lg" fontSize="sm">
                <AlertIcon />
                <AlertDescription>AI generation isn't switched on yet. Please check back soon.</AlertDescription>
              </Alert>
            )}
            <Flex align="center" gap="4" direction={{ base: "column", sm: "row" }}>
              <Box flex="1">
                <Text fontWeight={800} color="ink.900">
                  {missing ? missing : `This will use ${cost} credit${cost === 1 ? "" : "s"}`}
                </Text>
                <Text fontSize="sm" color="ink.500">
                  1 credit per slide{characters > 30000 ? ", plus a little extra for long material" : ""}. If anything fails, your credits come back.
                </Text>
              </Box>
              <Button variant="ghost" onClick={onClose}>
                Cancel
              </Button>
              <Button
                colorScheme="brand"
                size="lg"
                leftIcon={<HiOutlineSparkles />}
                onClick={generate}
                isDisabled={!!missing || short || !credits.data?.available}
              >
                Generate slides
              </Button>
            </Flex>
          </ModalFooter>
        )}
      </ModalContent>
    </Modal>
  );
};

export default AiGenerateModal;
