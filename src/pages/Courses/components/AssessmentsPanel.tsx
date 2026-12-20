import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  Avatar,
  Badge,
  Box,
  Button,
  Circle,
  Collapse,
  Flex,
  Grid,
  HStack,
  Icon,
  Progress,
  SimpleGrid,
  Skeleton,
  Table,
  TableContainer,
  Tbody,
  Td,
  Text,
  Th,
  Thead,
  Tooltip,
  Tr,
} from "@chakra-ui/react";
import {
  HiChevronDown,
  HiChevronUp,
  HiOutlineArrowDownTray,
  HiOutlineClipboardDocumentCheck,
} from "react-icons/hi2";
import { CourseDetail } from "src/api-endpoints/courses";
import { CourseResults, getCourseResults, resultsKey } from "src/api-endpoints/quizzes";
import { lessonQuizBuilderUrl } from "src/data/pageUrl";

type Attempt = CourseResults["attempts"][number];
type QuizRow = CourseResults["quizzes"][number];
type Filter = "all" | "passed" | "failed" | "none";

const csvCell = (v: string | number) => `"${String(v ?? "").replace(/"/g, '""')}"`;
const saveCsv = (name: string, header: (string | number)[], rows: (string | number)[][]) => {
  const blob = new Blob(["\ufeff" + [header, ...rows].map((r) => r.map(csvCell).join(",")).join("\r\n")], {
    type: "text/csv;charset=utf-8",
  });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  URL.revokeObjectURL(a.href);
};
const slug = (c: CourseDetail) => (c.code || c.title).replace(/[^\w-]+/g, "_");
const fmt = (d?: string) =>
  d ? new Date(d).toLocaleString(undefined, { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }) : "";
const scoreColor = (p: number, pass: number) => (p >= pass ? "green" : p >= pass - 15 ? "yellow" : "red");

const StatCard = ({ label, value, hint }: { label: string; value: string; hint?: string }) => (
  <Box bg="white" borderRadius="2xl" border="1px solid" borderColor="ink.100" boxShadow="card" p="5">
    <Text fontSize="xs" color="ink.500" fontWeight={600} textTransform="uppercase" letterSpacing="0.04em">
      {label}
    </Text>
    <Text fontSize="2xl" fontWeight={800} color="ink.900" mt="1">
      {value}
    </Text>
    {hint && (
      <Text fontSize="xs" color="ink.500" mt="0.5">
        {hint}
      </Text>
    )}
  </Box>
);

const AssessmentsPanel = ({ course }: { course: CourseDetail }) => {
  const results = useQuery({
    queryKey: resultsKey(course._id),
    queryFn: () => getCourseResults(course._id),
    refetchInterval: 60_000,
  });
  const [view, setView] = useState<"quiz" | "gradebook">("quiz");

  if (results.isLoading) return <Skeleton h="320px" borderRadius="2xl" />;
  const data = results.data;
  const published = (data?.quizzes ?? []).filter((q) => q.status === "published");

  if (!data || !published.length)
    return (
      <Flex direction="column" align="center" textAlign="center" gap="3" py="14" px="6" bg="white" border="1px dashed" borderColor="ink.200" borderRadius="2xl">
        <Circle size="64px" bg="brand.50" color="brand.600">
          <Icon as={HiOutlineClipboardDocumentCheck} boxSize={7} />
        </Circle>
        <Text fontWeight={700} color="ink.900" fontSize="lg" mt="1">
          {data?.quizzes.length ? "No published quizzes yet" : "No quizzes yet"}
        </Text>
        <Text fontSize="sm" color="ink.500" maxW="420px">
          {data?.quizzes.length
            ? "You have draft quizzes. Publish one and students' scores will show up here as they take it."
            : "Open a lesson's ⋯ menu and choose Create quiz. The AI writes the questions from your slides or notes; you check them and publish."}
        </Text>
      </Flex>
    );

  // best attempt per quiz per student
  const best = new Map<string, Attempt>();
  const tries = new Map<string, number>();
  for (const a of data.attempts) {
    const k = `${a.quiz}:${a.student}`;
    tries.set(k, (tries.get(k) ?? 0) + 1);
    const b = best.get(k);
    if (!b || a.percent > b.percent || (a.percent === b.percent && a.submittedAt < b.submittedAt)) best.set(k, a);
  }
  const bestOf = (quizId: string, studentId: string) => best.get(`${quizId}:${studentId}`);

  const bests = published.flatMap((q) => data.students.map((s) => bestOf(q._id, s.student)).filter(Boolean)) as Attempt[];
  const avg = bests.length ? Math.round(bests.reduce((n, a) => n + a.percent, 0) / bests.length) : 0;
  const slots = published.length * data.students.length;
  const passRate = bests.length ? Math.round((bests.filter((a) => a.passed).length / bests.length) * 100) : 0;

  const downloadGradebook = () => {
    const withMatric = course.matricNumber !== "off";
    const header = [
      "Full name",
      "Email",
      ...(withMatric ? ["Matric number"] : []),
      ...published.map((q) => `L${q.lessonNumber} quiz: ${q.lessonTitle} (%)`),
      "Quizzes taken",
      "Average (%)",
    ];
    const rows = data.students.map((s) => {
      const scores = published.map((q) => bestOf(q._id, s.student)?.percent);
      const taken = scores.filter((x) => x !== undefined) as number[];
      return [
        s.fullName,
        s.email,
        ...(withMatric ? [s.matricNumber] : []),
        ...scores.map((x) => (x === undefined ? "" : x)),
        `${taken.length} of ${published.length}`,
        taken.length ? Math.round(taken.reduce((a, b) => a + b, 0) / taken.length) : "",
      ];
    });
    saveCsv(`${slug(course)}_gradebook.csv`, header, rows);
  };

  return (
    <Box>
      <SimpleGrid columns={{ base: 1, sm: 3 }} spacing="4" mb="5">
        <StatCard label="Average score" value={bests.length ? `${avg}%` : "–"} hint="Best attempt per student" />
        <StatCard label="Pass rate" value={bests.length ? `${passRate}%` : "–"} hint={`of ${bests.length} quiz submissions`} />
        <StatCard label="Completion" value={`${slots ? Math.round((bests.length / slots) * 100) : 0}%`} hint={`${published.length} published ${published.length === 1 ? "quiz" : "quizzes"}`} />
      </SimpleGrid>

      <Flex justify="space-between" align="center" gap="3" mb="4" wrap="wrap">
        <HStack bg="ink.50" p="1" borderRadius="full" spacing="1">
          {(
            [
              ["quiz", "By quiz"],
              ["gradebook", "Gradebook"],
            ] as ["quiz" | "gradebook", string][]
          ).map(([id, label]) => (
            <Button
              key={id}
              size="sm"
              borderRadius="full"
              variant="ghost"
              bg={view === id ? "white" : "transparent"}
              boxShadow={view === id ? "sm" : "none"}
              color={view === id ? "ink.900" : "ink.500"}
              onClick={() => setView(id)}
            >
              {label}
            </Button>
          ))}
        </HStack>
        <Button variant="soft" size="sm" leftIcon={<HiOutlineArrowDownTray />} onClick={downloadGradebook}>
          Download gradebook (CSV)
        </Button>
      </Flex>

      {view === "quiz" ? (
        <ByQuiz course={course} data={data} quizzes={published} bestOf={bestOf} tries={tries} />
      ) : (
        <Gradebook data={data} quizzes={published} bestOf={bestOf} />
      )}
    </Box>
  );
};

const ByQuiz = ({
  course,
  data,
  quizzes,
  bestOf,
  tries,
}: {
  course: CourseDetail;
  data: CourseResults;
  quizzes: QuizRow[];
  bestOf: (q: string, s: string) => Attempt | undefined;
  tries: Map<string, number>;
}) => {
  const withMatric = course.matricNumber !== "off";
  const [quizId, setQuizId] = useState(quizzes[quizzes.length - 1]._id);
  const [filter, setFilter] = useState<Filter>("all");
  const [showQuestions, setShowQuestions] = useState(false);
  const quiz = quizzes.find((q) => q._id === quizId) ?? quizzes[0];

  const statusOf = (sid: string): Filter => {
    const b = bestOf(quiz._id, sid);
    return !b ? "none" : b.passed ? "passed" : "failed";
  };
  const counts = useMemo(() => {
    const c = { all: data.students.length, passed: 0, failed: 0, none: 0 };
    for (const s of data.students) c[statusOf(s.student)]++;
    return c;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, quiz]);

  const rows = data.students
    .filter((s) => filter === "all" || statusOf(s.student) === filter)
    .sort((a, b) => (bestOf(quiz._id, b.student)?.percent ?? -1) - (bestOf(quiz._id, a.student)?.percent ?? -1));

  const downloadQuiz = () => {
    const header = ["Full name", "Email", ...(withMatric ? ["Matric number"] : []), "Best score (%)", "Correct", "Questions", "Passed", "Attempts", "Submitted"];
    saveCsv(
      `${slug(course)}_lesson_${quiz.lessonNumber}_quiz.csv`,
      header,
      data.students.map((s) => {
        const b = bestOf(quiz._id, s.student);
        return [
          s.fullName,
          s.email,
          ...(withMatric ? [s.matricNumber] : []),
          b ? b.percent : "",
          b ? b.score : "",
          b ? b.total : quiz.questions.length,
          b ? (b.passed ? "Yes" : "No") : "Not taken",
          tries.get(`${quiz._id}:${s.student}`) ?? 0,
          b ? fmt(b.submittedAt) : "",
        ];
      }),
    );
  };

  return (
    <Grid templateColumns={{ base: "1fr", lg: "280px 1fr" }} gap="5" alignItems="start">
      <Box bg="white" borderRadius="2xl" border="1px solid" borderColor="ink.100" boxShadow="card" overflow="hidden" maxH={{ lg: "560px" }} overflowY="auto">
        {quizzes.map((q, i) => {
          const taken = data.students.filter((s) => bestOf(q._id, s.student));
          const avg = taken.length ? Math.round(taken.reduce((n, s) => n + (bestOf(q._id, s.student)?.percent ?? 0), 0) / taken.length) : null;
          const on = q._id === quiz._id;
          return (
            <Box
              key={q._id}
              as="button"
              type="button"
              w="full"
              textAlign="left"
              px="4"
              py="3"
              borderTop={i ? "1px solid" : "none"}
              borderColor="ink.100"
              bg={on ? "brand.50" : "white"}
              borderLeft="3px solid"
              borderLeftColor={on ? "brand.500" : "transparent"}
              _hover={{ bg: on ? "brand.50" : "ink.50" }}
              onClick={() => {
                setQuizId(q._id);
                setFilter("all");
              }}
            >
              <Text fontSize="xs" color="ink.500">
                Lesson {q.lessonNumber} quiz
              </Text>
              <Text fontSize="sm" fontWeight={600} color="ink.900" noOfLines={1}>
                {q.lessonTitle}
              </Text>
              <Text fontSize="xs" color="ink.600" mt="1">
                {taken.length}/{data.students.length} taken{avg !== null ? ` · avg ${avg}%` : ""}
              </Text>
            </Box>
          );
        })}
      </Box>

      <Box minW="0">
        <Flex justify="space-between" align={{ base: "flex-start", md: "center" }} gap="3" mb="3" direction={{ base: "column", md: "row" }}>
          <Box minW="0">
            <Text fontSize="xs" color="ink.500">
              Lesson {quiz.lessonNumber} quiz · {quiz.questions.length} questions · pass mark {quiz.passMark}%
            </Text>
            <Text fontWeight={700} color="ink.900" noOfLines={1}>
              {quiz.lessonTitle}
            </Text>
          </Box>
          <HStack flexShrink={0}>
            <Button size="sm" variant="ghost" as={Link} to={lessonQuizBuilderUrl(course._id, quiz.lesson)}>
              Open quiz
            </Button>
            <Button size="sm" variant="ghost" leftIcon={<HiOutlineArrowDownTray />} onClick={downloadQuiz}>
              CSV
            </Button>
          </HStack>
        </Flex>

        <Flex gap="2" mb="3" wrap="wrap">
          {(
            [
              ["all", "All"],
              ["passed", "Passed"],
              ["failed", "Below pass mark"],
              ["none", "Not taken"],
            ] as [Filter, string][]
          ).map(([id, label]) => (
            <Button key={id} size="xs" borderRadius="full" px="3" variant={filter === id ? "solid" : "outline"} colorScheme={filter === id ? "brand" : "gray"} onClick={() => setFilter(id)}>
              {label} · {counts[id]}
            </Button>
          ))}
        </Flex>

        <Box bg="white" borderRadius="2xl" border="1px solid" borderColor="ink.100" boxShadow="card" overflow="hidden">
          <TableContainer>
            <Table size="sm">
              <Thead bg="ink.50">
                <Tr>
                  <Th py="3">Student</Th>
                  {withMatric && <Th>Matric no.</Th>}
                  <Th>Best score</Th>
                  <Th>Result</Th>
                  <Th isNumeric>Attempts</Th>
                  <Th>Submitted</Th>
                </Tr>
              </Thead>
              <Tbody>
                {rows.map((s) => {
                  const b = bestOf(quiz._id, s.student);
                  return (
                    <Tr key={s._id}>
                      <Td py="3">
                        <Flex align="center" gap="3">
                          <Avatar size="sm" name={s.fullName} src={s.photoURL} />
                          <Box minW="0">
                            <Text fontWeight={600} fontSize="sm">
                              {s.fullName}
                            </Text>
                            <Text fontSize="xs" color="ink.500">
                              {s.email}
                            </Text>
                          </Box>
                        </Flex>
                      </Td>
                      {withMatric && (
                        <Td fontSize="sm" color={s.matricNumber ? "ink.800" : "ink.400"}>
                          {s.matricNumber || "Not given"}
                        </Td>
                      )}
                      <Td>
                        {b ? (
                          <Flex align="center" gap="2" minW="120px">
                            <Progress value={b.percent} size="xs" flex="1" borderRadius="full" colorScheme={scoreColor(b.percent, quiz.passMark)} />
                            <Text fontSize="xs" fontWeight={600} w="70px" textAlign="right">
                              {b.percent}% ({b.score}/{b.total})
                            </Text>
                          </Flex>
                        ) : (
                          <Text fontSize="xs" color="ink.400">
                            —
                          </Text>
                        )}
                      </Td>
                      <Td>
                        {b ? (
                          <Badge colorScheme={b.passed ? "green" : "orange"} textTransform="none" borderRadius="md">
                            {b.passed ? "Passed" : "Below pass mark"}
                          </Badge>
                        ) : (
                          <Badge colorScheme="gray" textTransform="none" borderRadius="md">
                            Not taken
                          </Badge>
                        )}
                      </Td>
                      <Td isNumeric fontSize="sm">
                        {tries.get(`${quiz._id}:${s.student}`) ?? 0}
                      </Td>
                      <Td fontSize="xs" color="ink.600">
                        {b ? fmt(b.submittedAt) : "—"}
                      </Td>
                    </Tr>
                  );
                })}
              </Tbody>
            </Table>
          </TableContainer>
          {!rows.length && (
            <Text textAlign="center" color="ink.500" fontSize="sm" py="8">
              No students here.
            </Text>
          )}
        </Box>

        {/* Question breakdown */}
        <Box bg="white" borderRadius="2xl" border="1px solid" borderColor="ink.100" boxShadow="card" mt="5" overflow="hidden">
          <Flex as="button" type="button" w="full" px="5" py="4" justify="space-between" align="center" onClick={() => setShowQuestions((v) => !v)}>
            <Box textAlign="left">
              <Text fontWeight={700} fontSize="sm">
                How each question went
              </Text>
              <Text fontSize="xs" color="ink.500">
                Spot topics the class found hard.
              </Text>
            </Box>
            <Icon as={showQuestions ? HiChevronUp : HiChevronDown} />
          </Flex>
          <Collapse in={showQuestions} animateOpacity>
            <Box px="5" pb="5">
              {quiz.questions.map((q, i) => {
                const pct = q.answered ? Math.round((q.correct / q.answered) * 100) : null;
                const wrongPicks = q.picks.map((n, j) => ({ n, j })).filter((p) => p.j !== q.answer && p.n > 0);
                const topWrong = wrongPicks.sort((a, b) => b.n - a.n)[0];
                return (
                  <Box key={q._id} py="3" borderTop={i ? "1px solid" : "none"} borderColor="ink.100">
                    <Flex justify="space-between" gap="3" align="flex-start">
                      <Text fontSize="sm" color="ink.900">
                        <Text as="span" fontWeight={700} color="ink.400" mr="2">
                          {i + 1}.
                        </Text>
                        {q.text}
                      </Text>
                      <Text fontSize="sm" fontWeight={700} color={pct === null ? "ink.400" : pct >= 70 ? "green.600" : pct >= 40 ? "yellow.700" : "red.500"} flexShrink={0}>
                        {pct === null ? "—" : `${pct}% right`}
                      </Text>
                    </Flex>
                    {pct !== null && <Progress value={pct} size="xs" mt="2" borderRadius="full" colorScheme={pct >= 70 ? "green" : pct >= 40 ? "yellow" : "red"} />}
                    {topWrong && pct !== null && pct < 70 && (
                      <Tooltip label={`${topWrong.n} of ${q.answered} picked this`}>
                        <Text fontSize="xs" color="ink.500" mt="1.5" display="inline-block">
                          Most common wrong answer: “{q.options[topWrong.j]}”
                        </Text>
                      </Tooltip>
                    )}
                  </Box>
                );
              })}
            </Box>
          </Collapse>
        </Box>
      </Box>
    </Grid>
  );
};

const Gradebook = ({
  data,
  quizzes,
  bestOf,
}: {
  data: CourseResults;
  quizzes: QuizRow[];
  bestOf: (q: string, s: string) => Attempt | undefined;
}) => (
  <Box bg="white" borderRadius="2xl" border="1px solid" borderColor="ink.100" boxShadow="card" overflow="hidden">
    <TableContainer>
      <Table size="sm">
        <Thead bg="ink.50">
          <Tr>
            <Th position="sticky" left="0" bg="ink.50" zIndex={1} py="3" minW="200px">
              Student
            </Th>
            {quizzes.map((q) => (
              <Th key={q._id} textAlign="center" px="2">
                <Tooltip label={q.lessonTitle} hasArrow>
                  <span>L{q.lessonNumber}</span>
                </Tooltip>
              </Th>
            ))}
            <Th isNumeric>Average</Th>
          </Tr>
        </Thead>
        <Tbody>
          {data.students.map((s) => {
            const scores = quizzes.map((q) => bestOf(q._id, s.student));
            const taken = scores.filter(Boolean) as Attempt[];
            const avg = taken.length ? Math.round(taken.reduce((n, a) => n + a.percent, 0) / taken.length) : null;
            return (
              <Tr key={s._id}>
                <Td position="sticky" left="0" bg="white" zIndex={1} py="2.5">
                  <Text fontSize="sm" fontWeight={600} noOfLines={1}>
                    {s.fullName}
                  </Text>
                  <Text fontSize="xs" color="ink.500" noOfLines={1}>
                    {s.matricNumber || s.email}
                  </Text>
                </Td>
                {scores.map((b, i) => (
                  <Td key={quizzes[i]._id} px="2" textAlign="center">
                    {b ? (
                      <Text fontSize="xs" fontWeight={700} color={`${scoreColor(b.percent, quizzes[i].passMark)}.600`}>
                        {b.percent}%
                      </Text>
                    ) : (
                      <Text fontSize="xs" color="ink.300">
                        —
                      </Text>
                    )}
                  </Td>
                ))}
                <Td isNumeric>
                  <Text fontSize="sm" fontWeight={700} color={avg === null ? "ink.400" : "ink.900"}>
                    {avg === null ? "—" : `${avg}%`}
                  </Text>
                </Td>
              </Tr>
            );
          })}
        </Tbody>
      </Table>
    </TableContainer>
    <Text px="4" py="3" borderTop="1px solid" borderColor="ink.100" fontSize="xs" color="ink.500">
      Best attempt per quiz. Green is at or above the pass mark; — means not taken yet.
    </Text>
  </Box>
);

export default AssessmentsPanel;
