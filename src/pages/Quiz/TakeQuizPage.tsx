import { useEffect, useMemo, useState } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Badge,
  Box,
  Button,
  Circle,
  CircularProgress,
  CircularProgressLabel,
  Flex,
  Heading,
  HStack,
  Icon,
  Progress,
  SimpleGrid,
  Skeleton,
  Stack,
  Text,
} from "@chakra-ui/react";
import {
  HiArrowLeft,
  HiArrowRight,
  HiCheck,
  HiOutlineClipboardDocumentCheck,
  HiOutlineLockClosed,
  HiOutlinePlayCircle,
  HiXMark,
} from "react-icons/hi2";
import toast from "react-hot-toast";
import { apiError, courseKey } from "src/api-endpoints/courses";
import {
  ReviewItem,
  StudentQuizView,
  SubmitResult,
  TutorQuizView,
  getLessonQuiz,
  quizKey,
  submitQuiz,
} from "src/api-endpoints/quizzes";
import { coursePageUrl, lessonQuizBuilderUrl, watchLessonPageUrl } from "src/data/pageUrl";

const LETTERS = "ABCDEF";

const Shell = ({ children, back }: { children: React.ReactNode; back: { to: string; label: string } }) => (
  <Box w="full" maxW="760px" mx="auto" px={{ base: 4, md: 6 }} py={{ base: 5, md: 8 }}>
    <Button as={Link} to={back.to} variant="ghost" size="sm" leftIcon={<HiArrowLeft />} mb="4" ml="-2" color="ink.600">
      {back.label}
    </Button>
    {children}
  </Box>
);

const Card = ({ children, ...rest }: any) => (
  <Box bg="white" borderRadius="2xl" border="1px solid" borderColor="ink.100" boxShadow="card" p={{ base: 5, md: 8 }} {...rest}>
    {children}
  </Box>
);

/** Answers marked right and wrong, with explanations. */
const Review = ({ items }: { items: ReviewItem[] }) => (
  <Stack spacing="4">
    {items.map((q, i) => (
      <Card key={q._id} p={{ base: 4, md: 6 }}>
        <HStack spacing="2" mb="2">
          <Circle size="22px" bg={q.correct ? "green.100" : "red.100"} color={q.correct ? "green.700" : "red.600"}>
            <Icon as={q.correct ? HiCheck : HiXMark} boxSize={3.5} />
          </Circle>
          <Text fontSize="xs" fontWeight={700} color="ink.500">
            Question {i + 1}
            {q.choice === -1 ? " · not answered" : ""}
          </Text>
        </HStack>
        <Text fontWeight={600} color="ink.900" mb="3">
          {q.text}
        </Text>
        <Stack spacing="2">
          {q.options.map((o, j) => {
            const isAnswer = j === q.answer;
            const isChoice = j === q.choice;
            return (
              <HStack
                key={j}
                spacing="3"
                px="3"
                py="2"
                borderRadius="lg"
                border="1px solid"
                borderColor={isAnswer ? "green.300" : isChoice ? "red.200" : "ink.100"}
                bg={isAnswer ? "green.50" : isChoice ? "red.50" : "white"}
              >
                <Text fontSize="sm" fontWeight={700} color="ink.400" w="3">
                  {LETTERS[j]}
                </Text>
                <Text fontSize="sm" flex="1">
                  {o}
                </Text>
                {isAnswer && <Badge colorScheme="green" textTransform="none">Right answer</Badge>}
                {isChoice && !isAnswer && <Badge colorScheme="red" textTransform="none">Your answer</Badge>}
              </HStack>
            );
          })}
        </Stack>
        {q.explanation && (
          <Text fontSize="sm" color="ink.600" mt="3" bg="ink.50" borderRadius="lg" px="3" py="2">
            {q.explanation}
          </Text>
        )}
      </Card>
    ))}
  </Stack>
);

const TakeQuizPage = () => {
  const { lessonId = "" } = useParams();
  const queryClient = useQueryClient();
  const data = useQuery({ queryKey: quizKey(lessonId), queryFn: () => getLessonQuiz(lessonId), retry: false });

  const [phase, setPhase] = useState<"intro" | "taking" | "check" | "result">("intro");
  const [index, setIndex] = useState(0);
  const storeKey = `quiz-answers-${lessonId}`;
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [startedAt, setStartedAt] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<SubmitResult | null>(null);

  // Restore an attempt in progress after a refresh.
  useEffect(() => {
    try {
      const saved = JSON.parse(sessionStorage.getItem(storeKey) || "null");
      if (saved?.answers) {
        setAnswers(saved.answers);
        setStartedAt(saved.startedAt || new Date().toISOString());
        setIndex(saved.index || 0);
        setPhase("taking");
      }
    } catch {
      /* ignore */
    }
  }, [storeKey]);

  useEffect(() => {
    if (phase === "taking" || phase === "check")
      sessionStorage.setItem(storeKey, JSON.stringify({ answers, startedAt, index }));
  }, [answers, startedAt, index, phase, storeKey]);

  // Leaving mid-quiz loses nothing, but warn anyway.
  useEffect(() => {
    if (phase !== "taking" && phase !== "check") return;
    const h = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, [phase]);

  const view = data.data?.role === "student" ? (data.data as StudentQuizView) : null;
  const questions = useMemo(() => view?.quiz.questions ?? [], [view]);
  const answered = questions.filter((q) => answers[q._id] !== undefined).length;

  if (data.data?.role === "tutor") {
    const t = data.data as TutorQuizView;
    return <Navigate to={t.lesson.course ? lessonQuizBuilderUrl(t.lesson.course, lessonId) : watchLessonPageUrl(lessonId)} replace />;
  }

  const back = view?.lesson.course
    ? { to: coursePageUrl(view.lesson.course), label: "Back to course" }
    : { to: watchLessonPageUrl(lessonId), label: "Back to lesson" };

  if (data.isLoading)
    return (
      <Shell back={{ to: watchLessonPageUrl(lessonId), label: "Back to lesson" }}>
        <Skeleton h="320px" borderRadius="2xl" />
      </Shell>
    );

  if (!view)
    return (
      <Shell back={{ to: watchLessonPageUrl(lessonId), label: "Back to lesson" }}>
        <Card textAlign="center">
          <Icon as={HiOutlineLockClosed} boxSize={10} color="ink.300" />
          <Text fontWeight={700} mt="3">
            {apiError(data.error, "There's no quiz for this lesson yet")}
          </Text>
        </Card>
      </Shell>
    );

  const s = view.quiz.settings;

  const start = () => {
    setAnswers({});
    setIndex(0);
    setStartedAt(new Date().toISOString());
    setResult(null);
    setPhase("taking");
  };

  const submit = async () => {
    setSubmitting(true);
    try {
      const r = await submitQuiz(lessonId, answers, startedAt);
      sessionStorage.removeItem(storeKey);
      setResult(r);
      setPhase("result");
      window.scrollTo({ top: 0 });
      queryClient.invalidateQueries(quizKey(lessonId));
      if (view.lesson.course) queryClient.invalidateQueries(courseKey(view.lesson.course));
    } catch (e) {
      toast.error(apiError(e));
    } finally {
      setSubmitting(false);
    }
  };

  /* ---------- Result ---------- */
  if (phase === "result" && result) {
    const a = result.attempt;
    return (
      <Shell back={back}>
        <Card textAlign="center" mb="6">
          <CircularProgress value={a.percent} size="128px" thickness="9px" color={a.passed ? "green.400" : "orange.400"} trackColor="ink.100">
            <CircularProgressLabel fontSize="2xl" fontWeight={800}>
              {a.percent}%
            </CircularProgressLabel>
          </CircularProgress>
          <Heading fontSize="2xl" mt="4">
            {a.passed ? "Well done, you passed" : "Not quite this time"}
          </Heading>
          <Text color="ink.600" mt="1">
            {a.score} of {a.total} correct · pass mark {result.passMark}%
          </Text>
          <Flex gap="3" justify="center" mt="6" wrap="wrap">
            {(result.attemptsLeft === null || result.attemptsLeft > 0) && (
              <Button colorScheme="brand" onClick={start}>
                Try again{result.attemptsLeft !== null ? ` (${result.attemptsLeft} left)` : ""}
              </Button>
            )}
            <Button as={Link} to={back.to} variant="outline">
              {back.label}
            </Button>
          </Flex>
        </Card>
        {result.review ? (
          <>
            <Heading fontSize="lg" mb="4">
              Your answers
            </Heading>
            <Review items={result.review} />
          </>
        ) : (
          <Text textAlign="center" fontSize="sm" color="ink.500">
            Your tutor has chosen not to show the answers.
          </Text>
        )}
      </Shell>
    );
  }

  /* ---------- Taking ---------- */
  if (phase === "taking") {
    const q = questions[index];
    const last = index === questions.length - 1;
    return (
      <Shell back={back}>
        <Flex justify="space-between" align="center" mb="2" fontSize="sm" color="ink.600">
          <Text fontWeight={600}>
            Question {index + 1} of {questions.length}
          </Text>
          <Text>{answered} answered</Text>
        </Flex>
        <Progress value={((index + 1) / questions.length) * 100} size="sm" borderRadius="full" colorScheme="purple" mb="5" />
        <Card>
          <Text fontSize={{ base: "lg", md: "xl" }} fontWeight={700} color="ink.900" mb="5" lineHeight="1.4">
            {q.text}
          </Text>
          <Stack spacing="3" role="radiogroup" aria-label={`Question ${index + 1}`}>
            {q.options.map((o, j) => {
              const on = answers[q._id] === o.i;
              return (
                <Box
                  key={o.i}
                  as="button"
                  type="button"
                  role="radio"
                  aria-checked={on}
                  onClick={() => setAnswers((a) => ({ ...a, [q._id]: o.i }))}
                  textAlign="left"
                  display="flex"
                  alignItems="center"
                  gap="3"
                  px="4"
                  py="3.5"
                  borderRadius="xl"
                  border="2px solid"
                  borderColor={on ? "brand.500" : "ink.100"}
                  bg={on ? "brand.50" : "white"}
                  _hover={{ borderColor: on ? "brand.500" : "ink.300" }}
                  transition="all 0.12s"
                >
                  <Circle size="28px" bg={on ? "brand.500" : "ink.50"} color={on ? "white" : "ink.600"} fontSize="sm" fontWeight={700} flexShrink={0}>
                    {LETTERS[j]}
                  </Circle>
                  <Text fontSize="md" color="ink.900">
                    {o.text}
                  </Text>
                </Box>
              );
            })}
          </Stack>
        </Card>

        <Flex justify="space-between" mt="5" gap="3">
          <Button variant="ghost" leftIcon={<HiArrowLeft />} onClick={() => setIndex((i) => i - 1)} isDisabled={index === 0}>
            Previous
          </Button>
          {last ? (
            <Button colorScheme="brand" rightIcon={<HiArrowRight />} onClick={() => setPhase("check")}>
              Review answers
            </Button>
          ) : (
            <Button colorScheme="brand" rightIcon={<HiArrowRight />} onClick={() => setIndex((i) => i + 1)}>
              Next
            </Button>
          )}
        </Flex>

        <Flex gap="2" wrap="wrap" justify="center" mt="6">
          {questions.map((qq, i) => (
            <Circle
              key={qq._id}
              as="button"
              size="32px"
              fontSize="xs"
              fontWeight={700}
              onClick={() => setIndex(i)}
              bg={i === index ? "brand.500" : answers[qq._id] !== undefined ? "brand.100" : "white"}
              color={i === index ? "white" : "ink.700"}
              border="1px solid"
              borderColor={i === index ? "brand.500" : "ink.200"}
              aria-label={`Go to question ${i + 1}`}
            >
              {i + 1}
            </Circle>
          ))}
        </Flex>
      </Shell>
    );
  }

  /* ---------- Check before submit ---------- */
  if (phase === "check") {
    const missing = questions.length - answered;
    return (
      <Shell back={back}>
        <Card textAlign="center">
          <Icon as={HiOutlineClipboardDocumentCheck} boxSize={10} color="brand.500" />
          <Heading fontSize="xl" mt="3">
            Ready to submit?
          </Heading>
          <Text color="ink.600" mt="2">
            You've answered {answered} of {questions.length} questions.
            {missing > 0 && ` ${missing} ${missing === 1 ? "is" : "are"} blank and will be marked wrong.`}
          </Text>
          <SimpleGrid columns={{ base: 5, sm: 10 }} spacing="2" mt="5" maxW="420px" mx="auto">
            {questions.map((qq, i) => (
              <Circle
                key={qq._id}
                as="button"
                size="32px"
                fontSize="xs"
                fontWeight={700}
                onClick={() => {
                  setIndex(i);
                  setPhase("taking");
                }}
                bg={answers[qq._id] !== undefined ? "brand.100" : "orange.100"}
                color={answers[qq._id] !== undefined ? "brand.700" : "orange.700"}
                aria-label={`Question ${i + 1}`}
              >
                {i + 1}
              </Circle>
            ))}
          </SimpleGrid>
          <Flex gap="3" justify="center" mt="6" wrap="wrap">
            <Button variant="outline" onClick={() => setPhase("taking")}>
              Go back
            </Button>
            <Button colorScheme="brand" onClick={submit} isLoading={submitting} loadingText="Submitting">
              Submit quiz
            </Button>
          </Flex>
          {view.attemptsLeft !== null && (
            <Text fontSize="xs" color="ink.500" mt="4">
              {view.attemptsLeft === 1 ? "This is your last attempt." : `You have ${view.attemptsLeft} attempts left.`}
            </Text>
          )}
        </Card>
      </Shell>
    );
  }

  /* ---------- Intro ---------- */
  const best = view.attempts.reduce((b, a) => (!b || a.percent > b.percent ? a : b), null as null | (typeof view.attempts)[number]);
  const usedUp = view.attemptsLeft === 0;
  return (
    <Shell back={back}>
      <Card>
        <Text fontSize="sm" color="ink.500">
          Lesson quiz
        </Text>
        <Heading fontSize={{ base: "xl", md: "2xl" }} mt="1">
          {view.lesson.title}
        </Heading>
        <Flex gap="6" wrap="wrap" mt="5" fontSize="sm" color="ink.700">
          <Text>
            <b>{view.quiz.questionCount}</b> questions
          </Text>
          <Text>
            Pass mark <b>{s.passMark}%</b>
          </Text>
          <Text>{s.attemptsAllowed === 0 ? "Unlimited attempts" : `${s.attemptsAllowed} ${s.attemptsAllowed === 1 ? "attempt" : "attempts"}`}</Text>
        </Flex>

        {best && (
          <HStack mt="5" bg={best.passed ? "green.50" : "orange.50"} borderRadius="xl" px="4" py="3" spacing="3">
            <Text fontWeight={800} fontSize="lg" color={best.passed ? "green.700" : "orange.700"}>
              {best.percent}%
            </Text>
            <Text fontSize="sm" color="ink.700">
              Your best score · {best.score} of {best.total} · {best.passed ? "passed" : "not passed"}
            </Text>
          </HStack>
        )}

        {!view.watched && s.requireWatch ? (
          <Box mt="6" bg="ink.50" borderRadius="xl" p="4">
            <Text fontWeight={700} fontSize="sm">
              Watch the lesson first
            </Text>
            <Text fontSize="sm" color="ink.600" mt="1">
              The quiz opens once you've watched at least 80% of the lesson. You're at {view.watchedPercent}%.
            </Text>
            <Progress value={view.watchedPercent} size="sm" mt="3" borderRadius="full" colorScheme="purple" />
            <Button as={Link} to={watchLessonPageUrl(lessonId)} mt="4" size="sm" colorScheme="brand" leftIcon={<HiOutlinePlayCircle />}>
              Watch the lesson
            </Button>
          </Box>
        ) : usedUp ? (
          <Text mt="6" fontSize="sm" color="ink.600">
            You've used all your attempts at this quiz.
          </Text>
        ) : (
          <Box mt="6">
            <Text fontSize="sm" color="ink.600" mb="4">
              Answer each question, then review before you submit. Your answers are kept if you refresh the page.
            </Text>
            <Button colorScheme="brand" size="lg" onClick={start} isDisabled={!view.canStart}>
              {view.attempts.length ? "Start a new attempt" : "Start quiz"}
            </Button>
          </Box>
        )}
      </Card>

      {view.lastReview && (
        <Box mt="8">
          <Heading fontSize="lg" mb="4">
            Your last attempt
          </Heading>
          <Review items={view.lastReview} />
        </Box>
      )}
    </Shell>
  );
};

export default TakeQuizPage;
