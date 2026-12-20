import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertDialog,
  AlertDialogBody,
  AlertDialogContent,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogOverlay,
  Badge,
  Box,
  Button,
  ButtonGroup,
  Checkbox,
  Circle,
  Flex,
  FormControl,
  FormHelperText,
  FormLabel,
  Grid,
  Heading,
  HStack,
  Icon,
  IconButton,
  Input,
  Menu,
  MenuButton,
  MenuItem,
  MenuList,
  Radio,
  Select,
  Skeleton,
  Spinner,
  Stack,
  Switch,
  Text,
  Textarea,
  Tooltip,
} from "@chakra-ui/react";
import {
  HiArrowLeft,
  HiEllipsisVertical,
  HiOutlineArrowPath,
  HiOutlineDocumentArrowUp,
  HiOutlineEye,
  HiOutlineEyeSlash,
  HiOutlineLockClosed,
  HiOutlinePencilSquare,
  HiOutlinePlus,
  HiOutlineSparkles,
  HiOutlineTrash,
  HiXMark,
} from "react-icons/hi2";
import toast from "react-hot-toast";
import { apiError } from "src/api-endpoints/courses";
import {
  QuizQuestion,
  QuizSettings,
  TutorQuizView,
  deleteQuiz,
  generateQuiz,
  getLessonQuiz,
  publishQuiz,
  quizKey,
  saveQuiz,
} from "src/api-endpoints/quizzes";
import { coursePageUrl } from "src/data/pageUrl";

const DEFAULT_SETTINGS: QuizSettings = {
  attemptsAllowed: 1,
  passMark: 50,
  showAnswers: true,
  requireWatch: true,
  shuffle: true,
};

const blankQuestion = (): QuizQuestion => ({ text: "", options: ["", "", "", ""], answer: 0, explanation: "" });
const LETTERS = "ABCDEF";
const WORKING = ["Reading your lesson material…", "Writing questions…", "Checking every answer…", "Almost done…"];

/* ---------------- AI generator ---------------- */

const Generator = ({
  lessonId,
  hasSlides,
  replacing,
  onDone,
  onManual,
  onCancel,
}: {
  lessonId: string;
  hasSlides: boolean;
  replacing: boolean;
  onDone: () => void;
  onManual?: () => void;
  onCancel?: () => void;
}) => {
  const [useSlides, setUseSlides] = useState(hasSlides);
  const [notes, setNotes] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [count, setCount] = useState(10);
  const [difficulty, setDifficulty] = useState("mixed");
  const [busy, setBusy] = useState(false);
  const [step, setStep] = useState(0);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!busy) return;
    setStep(0);
    const t = setInterval(() => setStep((s) => Math.min(s + 1, WORKING.length - 1)), 7000);
    return () => clearInterval(t);
  }, [busy]);

  const nothing = !useSlides && !notes.trim() && !file;

  const run = async () => {
    setBusy(true);
    try {
      const quiz = await generateQuiz(lessonId, { notes, file, count, difficulty, useSlides });
      toast.success(`${quiz.questions.length} questions written. Check them before publishing.`);
      onDone();
    } catch (e) {
      toast.error(apiError(e, "The AI couldn't write the quiz. Please try again."));
    } finally {
      setBusy(false);
    }
  };

  if (busy)
    return (
      <Flex direction="column" align="center" textAlign="center" gap="4" py="16" bg="white" borderRadius="2xl" border="1px solid" borderColor="ink.100" boxShadow="card">
        <Spinner size="xl" color="brand.500" thickness="3px" />
        <Text fontWeight={700} fontSize="lg">
          {WORKING[step]}
        </Text>
        <Text fontSize="sm" color="ink.500" maxW="360px">
          This usually takes 20 to 60 seconds. Keep this page open.
        </Text>
      </Flex>
    );

  return (
    <Box bg="white" borderRadius="2xl" border="1px solid" borderColor="ink.100" boxShadow="card" p={{ base: 5, md: 7 }}>
      <HStack spacing="3" mb="1">
        <Circle size="40px" bg="brand.50" color="brand.600">
          <Icon as={HiOutlineSparkles} boxSize={5} />
        </Circle>
        <Box>
          <Heading fontSize="lg">{replacing ? "Rewrite the quiz with AI" : "Write the quiz with AI"}</Heading>
          <Text fontSize="sm" color="ink.500">
            Multiple-choice questions taken only from your lesson material.
          </Text>
        </Box>
      </HStack>

      <Stack spacing="5" mt="6">
        <Box>
          <Text fontSize="sm" fontWeight={700} color="ink.800" mb="2">
            What should the questions come from?
          </Text>
          <Stack spacing="3">
            <Checkbox isChecked={useSlides} onChange={(e) => setUseSlides(e.target.checked)} isDisabled={!hasSlides} colorScheme="purple">
              <Text fontSize="sm">
                The lesson's slides and text{" "}
                {!hasSlides && (
                  <Text as="span" color="ink.400">
                    (this lesson has none)
                  </Text>
                )}
              </Text>
            </Checkbox>
            <FormControl>
              <FormLabel fontSize="sm" color="ink.700" mb="1">
                Lesson notes (optional)
              </FormLabel>
              <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={5} placeholder="Paste your lecture notes, key points or a transcript…" fontSize="sm" />
            </FormControl>
            <Box>
              <input
                ref={fileRef}
                type="file"
                hidden
                accept=".pdf,.docx,.pptx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.openxmlformats-officedocument.presentationml.presentation"
                onChange={(e) => setFile(e.target.files?.[0] ?? null)}
              />
              {file ? (
                <HStack bg="ink.50" borderRadius="lg" px="3" py="2" justify="space-between">
                  <HStack minW="0">
                    <Icon as={HiOutlineDocumentArrowUp} color="brand.600" />
                    <Text fontSize="sm" noOfLines={1}>
                      {file.name}
                    </Text>
                  </HStack>
                  <IconButton aria-label="Remove file" icon={<HiXMark />} size="xs" variant="ghost" onClick={() => setFile(null)} />
                </HStack>
              ) : (
                <Button variant="outline" size="sm" leftIcon={<HiOutlineDocumentArrowUp />} onClick={() => fileRef.current?.click()}>
                  Upload lesson material (PDF, Word, PowerPoint)
                </Button>
              )}
            </Box>
          </Stack>
        </Box>

        <Flex gap="6" wrap="wrap">
          <Box>
            <Text fontSize="sm" fontWeight={700} color="ink.800" mb="2">
              Questions
            </Text>
            <ButtonGroup size="sm" isAttached variant="outline">
              {[5, 10, 15, 20].map((n) => (
                <Button key={n} onClick={() => setCount(n)} bg={count === n ? "brand.500" : "white"} color={count === n ? "white" : "ink.700"} _hover={{ bg: count === n ? "brand.600" : "ink.50" }}>
                  {n}
                </Button>
              ))}
            </ButtonGroup>
          </Box>
          <Box>
            <Text fontSize="sm" fontWeight={700} color="ink.800" mb="2">
              Difficulty
            </Text>
            <ButtonGroup size="sm" isAttached variant="outline">
              {[
                ["easy", "Easy"],
                ["mixed", "Mixed"],
                ["hard", "Hard"],
              ].map(([id, label]) => (
                <Button key={id} onClick={() => setDifficulty(id)} bg={difficulty === id ? "brand.500" : "white"} color={difficulty === id ? "white" : "ink.700"} _hover={{ bg: difficulty === id ? "brand.600" : "ink.50" }}>
                  {label}
                </Button>
              ))}
            </ButtonGroup>
          </Box>
        </Flex>

        <Box bg="ink.50" borderRadius="lg" px="4" py="3">
          <Text fontSize="xs" color="ink.600">
            The AI can get things wrong. You'll see every question, answer and explanation before anything reaches your students.
          </Text>
        </Box>

        <Flex gap="3" wrap="wrap">
          <Button colorScheme="brand" leftIcon={<HiOutlineSparkles />} onClick={run} isDisabled={nothing}>
            {replacing ? "Rewrite questions" : "Write quiz"}
          </Button>
          {onManual && (
            <Button variant="ghost" leftIcon={<HiOutlinePencilSquare />} onClick={onManual}>
              Write questions myself
            </Button>
          )}
          {onCancel && (
            <Button variant="ghost" onClick={onCancel}>
              Cancel
            </Button>
          )}
        </Flex>
        {nothing && (
          <Text fontSize="xs" color="ink.500" mt="-3">
            Tick the lesson slides, paste notes or upload a file.
          </Text>
        )}
      </Stack>
    </Box>
  );
};

/* ---------------- One question ---------------- */

const QuestionCard = ({
  index,
  q,
  locked,
  onChange,
  onRemove,
}: {
  index: number;
  q: QuizQuestion;
  locked: boolean;
  onChange: (q: QuizQuestion) => void;
  onRemove: () => void;
}) => {
  const setOption = (i: number, v: string) => onChange({ ...q, options: q.options.map((o, j) => (j === i ? v : o)) });
  const removeOption = (i: number) =>
    onChange({
      ...q,
      options: q.options.filter((_, j) => j !== i),
      answer: q.answer === i ? 0 : q.answer > i ? q.answer - 1 : q.answer,
    });

  return (
    <Box bg="white" borderRadius="2xl" border="1px solid" borderColor="ink.100" boxShadow="card" p={{ base: 4, md: 5 }}>
      <Flex justify="space-between" align="center" mb="3">
        <Text fontSize="xs" fontWeight={700} color="brand.600" textTransform="uppercase" letterSpacing="0.05em">
          Question {index + 1}
        </Text>
        {!locked && (
          <Tooltip label="Delete question">
            <IconButton aria-label={`Delete question ${index + 1}`} icon={<HiOutlineTrash />} size="sm" variant="ghost" color="ink.400" onClick={onRemove} />
          </Tooltip>
        )}
      </Flex>
      <Textarea
        value={q.text}
        onChange={(e) => onChange({ ...q, text: e.target.value })}
        placeholder="Type the question"
        rows={2}
        fontWeight={600}
        isReadOnly={locked}
        mb="3"
      />
      <Stack spacing="2">
        {q.options.map((o, i) => {
          const right = q.answer === i;
          return (
            <HStack
              key={i}
              spacing="3"
              borderRadius="lg"
              border="1px solid"
              borderColor={right ? "green.300" : "ink.100"}
              bg={right ? "green.50" : "white"}
              px="3"
              py="1.5"
            >
              <Tooltip label={right ? "Correct answer" : "Mark as correct"}>
                <Box>
                  <Radio isChecked={right} onChange={() => !locked && onChange({ ...q, answer: i })} colorScheme="green" isReadOnly={locked} aria-label={`Option ${LETTERS[i]} is correct`} />
                </Box>
              </Tooltip>
              <Text fontSize="sm" fontWeight={700} color="ink.400" w="3">
                {LETTERS[i]}
              </Text>
              <Input
                value={o}
                onChange={(e) => setOption(i, e.target.value)}
                variant="unstyled"
                placeholder={`Option ${LETTERS[i]}`}
                fontSize="sm"
                isReadOnly={locked}
              />
              {right && (
                <Badge colorScheme="green" textTransform="none" flexShrink={0}>
                  Correct
                </Badge>
              )}
              {!locked && q.options.length > 2 && (
                <IconButton aria-label="Remove option" icon={<HiXMark />} size="xs" variant="ghost" color="ink.400" onClick={() => removeOption(i)} />
              )}
            </HStack>
          );
        })}
      </Stack>
      {!locked && q.options.length < 6 && (
        <Button size="xs" variant="ghost" leftIcon={<HiOutlinePlus />} mt="2" onClick={() => onChange({ ...q, options: [...q.options, ""] })}>
          Add option
        </Button>
      )}
      <FormControl mt="3">
        <FormLabel fontSize="xs" color="ink.500" mb="1">
          Explanation (shown to students after they submit)
        </FormLabel>
        <Textarea value={q.explanation} onChange={(e) => onChange({ ...q, explanation: e.target.value })} rows={2} fontSize="sm" placeholder="Why the right answer is right" isReadOnly={locked} />
      </FormControl>
    </Box>
  );
};

/* ---------------- Page ---------------- */

const QuizBuilderPage = () => {
  const { id: courseId = "", lessonId = "" } = useParams();
  const queryClient = useQueryClient();
  const data = useQuery({ queryKey: quizKey(lessonId), queryFn: () => getLessonQuiz(lessonId), retry: false });
  const view = data.data?.role === "tutor" ? (data.data as TutorQuizView) : null;

  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [settings, setSettings] = useState<QuizSettings>(DEFAULT_SETTINGS);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [mode, setMode] = useState<"auto" | "generate" | "edit">("auto");
  const [confirm, setConfirm] = useState<null | "delete" | "reset">(null);
  const cancelRef = useRef<HTMLButtonElement>(null);

  // Load server state into the editor whenever it changes and nothing is unsaved.
  useEffect(() => {
    if (!view || dirty) return;
    setQuestions(view.quiz?.questions ?? []);
    setSettings({ ...DEFAULT_SETTINGS, ...(view.quiz?.settings ?? {}) });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view?.quiz?.updatedAt, view?.quiz?._id]);

  // Warn before leaving with unsaved edits.
  useEffect(() => {
    if (!dirty) return;
    const h = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, [dirty]);

  const locked = (view?.attemptCount ?? 0) > 0;
  const published = view?.quiz?.status === "published";
  const showGenerator = mode === "generate" || (mode === "auto" && !view?.quiz?.questions.length && !questions.length);

  const problems = useMemo(() => {
    const out: string[] = [];
    questions.forEach((q, i) => {
      if (!q.text.trim()) out.push(`Question ${i + 1} has no text`);
      else if (q.options.some((o) => !o.trim())) out.push(`Question ${i + 1} has an empty option`);
    });
    return out;
  }, [questions]);

  const refresh = async () => {
    await queryClient.invalidateQueries(quizKey(lessonId));
    queryClient.invalidateQueries(["courses"]);
  };

  const update = (fn: (qs: QuizQuestion[]) => QuizQuestion[]) => {
    setQuestions(fn);
    setDirty(true);
  };
  const updateSettings = (patch: Partial<QuizSettings>) => {
    setSettings((s) => ({ ...s, ...patch }));
    setDirty(true);
  };

  const save = async (quiet = false) => {
    if (problems.length) {
      toast.error(problems[0]);
      return false;
    }
    setSaving(true);
    try {
      await saveQuiz(lessonId, { ...(locked ? {} : { questions }), settings });
      setDirty(false);
      await refresh();
      if (!quiet) toast.success("Quiz saved");
      return true;
    } catch (e) {
      toast.error(apiError(e));
      return false;
    } finally {
      setSaving(false);
    }
  };

  const togglePublish = async () => {
    if (dirty && !(await save(true))) return;
    setSaving(true);
    try {
      await publishQuiz(lessonId, !published);
      await refresh();
      toast.success(published ? "Quiz hidden from students" : "Quiz published. Students see it after watching the lesson.");
    } catch (e) {
      toast.error(apiError(e));
    } finally {
      setSaving(false);
    }
  };

  const doConfirm = async () => {
    const what = confirm;
    setConfirm(null);
    try {
      await deleteQuiz(lessonId, what === "reset");
      setDirty(false);
      if (what === "delete") {
        setQuestions([]);
        setMode("auto");
      }
      await refresh();
      toast.success(what === "reset" ? "Results cleared. You can edit the questions again." : "Quiz deleted");
    } catch (e) {
      toast.error(apiError(e));
    }
  };

  const backTo = coursePageUrl(courseId);

  if (data.isLoading)
    return (
      <Box maxW="1100px" mx="auto" px={{ base: 4, md: 8 }} py="8">
        <Skeleton h="400px" borderRadius="2xl" />
      </Box>
    );

  if (!view)
    return (
      <Flex direction="column" align="center" py="20" gap="3" textAlign="center" px="6">
        <Icon as={HiOutlineLockClosed} boxSize={10} color="ink.300" />
        <Text fontWeight={700}>{apiError(data.error, "Only the lesson's tutor can edit its quiz")}</Text>
        <Button as={Link} to={backTo} variant="ghost" leftIcon={<HiArrowLeft />}>
          Back to course
        </Button>
      </Flex>
    );

  return (
    <Box w="full" maxW="1100px" mx="auto" px={{ base: 4, md: 6, xl: 8 }} py={{ base: 5, md: 8 }} pb="28">
      <Button as={Link} to={backTo} variant="ghost" size="sm" leftIcon={<HiArrowLeft />} mb="4" ml="-2" color="ink.600">
        Back to course
      </Button>

      <Flex justify="space-between" align={{ base: "flex-start", md: "center" }} gap="4" mb="6" direction={{ base: "column", md: "row" }}>
        <Box minW="0">
          <HStack spacing="2" mb="1">
            <Text fontSize="sm" color="ink.500">
              Lesson quiz
            </Text>
            {view.quiz && (
              <Badge colorScheme={published ? "green" : "gray"} textTransform="none" borderRadius="md">
                {published ? "Published" : "Draft"}
              </Badge>
            )}
          </HStack>
          <Heading fontSize={{ base: "xl", md: "2xl" }} noOfLines={2}>
            {view.lesson.title}
          </Heading>
        </Box>
        {!!view.quiz?.questions.length && !showGenerator && (
          <HStack spacing="2" flexShrink={0}>
            <Button
              colorScheme={published ? "gray" : "brand"}
              variant={published ? "outline" : "solid"}
              leftIcon={published ? <HiOutlineEyeSlash /> : <HiOutlineEye />}
              onClick={togglePublish}
              isLoading={saving}
            >
              {published ? "Unpublish" : "Publish to students"}
            </Button>
            <Menu placement="bottom-end">
              <MenuButton as={IconButton} aria-label="More quiz options" icon={<HiEllipsisVertical />} variant="ghost" />
              <MenuList fontSize="sm">
                {!locked && (
                  <MenuItem icon={<HiOutlineSparkles />} onClick={() => setMode("generate")}>
                    Rewrite with AI
                  </MenuItem>
                )}
                {locked && (
                  <MenuItem icon={<HiOutlineArrowPath />} onClick={() => setConfirm("reset")}>
                    Clear all results
                  </MenuItem>
                )}
                <MenuItem icon={<HiOutlineTrash />} color="red.600" onClick={() => setConfirm("delete")}>
                  Delete quiz
                </MenuItem>
              </MenuList>
            </Menu>
          </HStack>
        )}
      </Flex>

      {!view.lesson.course && (
        <Box bg="yellow.50" borderRadius="xl" p="4" mb="5" fontSize="sm" color="yellow.900">
          This lesson isn't in a course, so students can't take its quiz yet.
        </Box>
      )}

      {showGenerator ? (
        <Box maxW="720px">
          <Generator
            lessonId={lessonId}
            hasSlides={view.hasSlides}
            replacing={!!view.quiz?.questions.length}
            onDone={async () => {
              setDirty(false);
              setMode("edit");
              await refresh();
            }}
            onManual={
              view.quiz?.questions.length
                ? undefined
                : () => {
                    setQuestions([blankQuestion()]);
                    setDirty(true);
                    setMode("edit");
                  }
            }
            onCancel={view.quiz?.questions.length ? () => setMode("edit") : undefined}
          />
        </Box>
      ) : (
        <Grid templateColumns={{ base: "1fr", lg: "1fr 300px" }} gap="6" alignItems="start">
          <Stack spacing="4">
            {locked && (
              <HStack bg="ink.50" borderRadius="xl" p="4" spacing="3" align="flex-start">
                <Icon as={HiOutlineLockClosed} color="ink.500" mt="0.5" />
                <Text fontSize="sm" color="ink.700">
                  {view.attemptCount} {view.attemptCount === 1 ? "student has" : "students have"} taken this quiz, so the questions are locked to keep
                  scores fair. You can still change the settings, or clear all results to edit.
                </Text>
              </HStack>
            )}
            {view.quiz?.source?.model && !locked && (
              <Text fontSize="xs" color="ink.500">
                Written by AI from{" "}
                {[view.quiz.source.slides && "the lesson slides", view.quiz.source.notes && "your notes", view.quiz.source.file && `“${view.quiz.source.file}”`]
                  .filter(Boolean)
                  .join(", ")}
                . Read each question and fix anything that's off.
              </Text>
            )}
            {questions.map((q, i) => (
              <QuestionCard
                key={q._id ?? `new-${i}`}
                index={i}
                q={q}
                locked={locked}
                onChange={(next) => update((qs) => qs.map((x, j) => (j === i ? next : x)))}
                onRemove={() => update((qs) => qs.filter((_, j) => j !== i))}
              />
            ))}
            {!locked && (
              <Button variant="outline" leftIcon={<HiOutlinePlus />} onClick={() => update((qs) => [...qs, blankQuestion()])} alignSelf="flex-start">
                Add a question
              </Button>
            )}
          </Stack>

          {/* Settings */}
          <Box position={{ lg: "sticky" }} top="6">
            <Box bg="white" borderRadius="2xl" border="1px solid" borderColor="ink.100" boxShadow="card" p="5">
              <Text fontWeight={700} mb="4">
                Settings
              </Text>
              <Stack spacing="4">
                <FormControl>
                  <FormLabel fontSize="sm" mb="1">
                    Attempts per student
                  </FormLabel>
                  <Select size="sm" value={settings.attemptsAllowed} onChange={(e) => updateSettings({ attemptsAllowed: Number(e.target.value) })}>
                    <option value={1}>1 attempt</option>
                    <option value={2}>2 attempts</option>
                    <option value={3}>3 attempts</option>
                    <option value={0}>Unlimited</option>
                  </Select>
                  <FormHelperText fontSize="xs">Their best score counts.</FormHelperText>
                </FormControl>
                <FormControl>
                  <FormLabel fontSize="sm" mb="1">
                    Pass mark
                  </FormLabel>
                  <Select size="sm" value={settings.passMark} onChange={(e) => updateSettings({ passMark: Number(e.target.value) })}>
                    {[40, 50, 60, 70, 80, 90, 100].map((n) => (
                      <option key={n} value={n}>
                        {n}%
                      </option>
                    ))}
                  </Select>
                </FormControl>
                {(
                  [
                    ["requireWatch", "Watch 80% of the lesson first"],
                    ["showAnswers", "Show answers after submitting"],
                    ["shuffle", "Shuffle questions and options"],
                  ] as [keyof QuizSettings, string][]
                ).map(([k, label]) => (
                  <Flex key={k} justify="space-between" align="center" gap="3">
                    <Text fontSize="sm">{label}</Text>
                    <Switch colorScheme="purple" isChecked={!!settings[k]} onChange={(e) => updateSettings({ [k]: e.target.checked })} />
                  </Flex>
                ))}
              </Stack>
              <Box borderTop="1px solid" borderColor="ink.100" mt="5" pt="4">
                <Text fontSize="sm" color="ink.600">
                  {questions.length} {questions.length === 1 ? "question" : "questions"}
                  {view.attemptCount ? ` · ${view.attemptCount} submitted` : ""}
                </Text>
              </Box>
            </Box>
          </Box>
        </Grid>
      )}

      {/* Save bar */}
      {dirty && !showGenerator && (
        <Flex position="fixed" bottom="0" left="0" right="0" zIndex={20} justify="center" p="4" pointerEvents="none">
          <HStack bg="ink.900" color="white" borderRadius="full" px="5" py="2.5" boxShadow="xl" spacing="4" pointerEvents="auto">
            <Text fontSize="sm">You have unsaved changes</Text>
            <Button
              size="sm"
              variant="ghost"
              color="whiteAlpha.800"
              _hover={{ bg: "whiteAlpha.200" }}
              onClick={() => {
                setDirty(false);
                setQuestions(view.quiz?.questions ?? []);
                setSettings({ ...DEFAULT_SETTINGS, ...(view.quiz?.settings ?? {}) });
                if (!view.quiz?.questions.length) setMode("auto");
              }}
            >
              Discard
            </Button>
            <Button size="sm" colorScheme="brand" onClick={() => save()} isLoading={saving}>
              Save
            </Button>
          </HStack>
        </Flex>
      )}

      <AlertDialog isOpen={!!confirm} leastDestructiveRef={cancelRef} onClose={() => setConfirm(null)} isCentered>
        <AlertDialogOverlay>
          <AlertDialogContent borderRadius="2xl">
            <AlertDialogHeader>{confirm === "reset" ? "Clear all results?" : "Delete this quiz?"}</AlertDialogHeader>
            <AlertDialogBody color="ink.600">
              {confirm === "reset"
                ? "Every student's attempts and scores for this quiz are deleted, and they can take it again. This can't be undone."
                : "The questions and every student's scores for this quiz are deleted. This can't be undone."}
            </AlertDialogBody>
            <AlertDialogFooter gap="3">
              <Button ref={cancelRef} variant="ghost" onClick={() => setConfirm(null)}>
                Cancel
              </Button>
              <Button colorScheme="red" onClick={doConfirm}>
                {confirm === "reset" ? "Clear results" : "Delete quiz"}
              </Button>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialogOverlay>
      </AlertDialog>
    </Box>
  );
};

export default QuizBuilderPage;
