import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Avatar,
  Badge,
  Box,
  Button,
  Circle,
  Flex,
  Grid,
  HStack,
  Icon,
  Input,
  InputGroup,
  InputLeftElement,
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
  HiCheck,
  HiOutlineArrowDownTray,
  HiOutlineChartBar,
  HiOutlineMagnifyingGlass,
} from "react-icons/hi2";
import {
  AttendanceRecord,
  AttendanceReport,
  AttendanceStudent,
  CourseDetail,
  attendanceKey,
  getAttendance,
} from "src/api-endpoints/courses";

type View = "lesson" | "register";
type Filter = "all" | "attended" | "partial" | "none";

const csvCell = (v: string | number) => `"${String(v ?? "").replace(/"/g, '""')}"`;
const fmtDate = (d?: string | null) =>
  d ? new Date(d).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" }) : "";
const fmtDateTime = (d?: string | null) =>
  d
    ? new Date(d).toLocaleString(undefined, { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })
    : "";

const saveCsv = (name: string, header: (string | number)[], rows: (string | number)[][]) => {
  const text = [header, ...rows].map((r) => r.map(csvCell).join(",")).join("\r\n");
  const blob = new Blob(["\ufeff" + text], { type: "text/csv;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  URL.revokeObjectURL(a.href);
};

const slug = (course: CourseDetail) => (course.code || course.title).replace(/[^\w-]+/g, "_");

const statusOf = (r?: AttendanceRecord): Filter => (!r || !r.percent ? "none" : r.attended ? "attended" : "partial");

const StatusBadge = ({ record }: { record?: AttendanceRecord }) => {
  const s = statusOf(record);
  if (s === "attended")
    return (
      <Badge colorScheme="green" borderRadius="md" px="2" py="0.5" textTransform="none">
        Attended
      </Badge>
    );
  if (s === "partial")
    return (
      <Badge colorScheme="yellow" borderRadius="md" px="2" py="0.5" textTransform="none">
        Partly watched
      </Badge>
    );
  return (
    <Badge colorScheme="gray" borderRadius="md" px="2" py="0.5" textTransform="none">
      Not started
    </Badge>
  );
};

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

const Empty = ({ title, body }: { title: string; body: string }) => (
  <Flex direction="column" align="center" textAlign="center" gap="3" py="14" px="6" bg="white" border="1px dashed" borderColor="ink.200" borderRadius="2xl">
    <Circle size="64px" bg="brand.50" color="brand.600">
      <Icon as={HiOutlineChartBar} boxSize={7} />
    </Circle>
    <Text fontWeight={700} color="ink.900" fontSize="lg" mt="1">
      {title}
    </Text>
    <Text fontSize="sm" color="ink.500" maxW="400px">
      {body}
    </Text>
  </Flex>
);

const AttendancePanel = ({ course }: { course: CourseDetail }) => {
  const report = useQuery({
    queryKey: attendanceKey(course._id),
    queryFn: () => getAttendance(course._id),
    refetchInterval: 60_000,
  });
  const [view, setView] = useState<View>("lesson");

  if (report.isLoading) return <Skeleton h="320px" borderRadius="2xl" />;
  if (report.isError || !report.data)
    return <Empty title="Attendance didn't load" body="Check your connection and open this tab again." />;

  const data = report.data;
  if (!data.lessons.length)
    return <Empty title="No lessons yet" body="Add a lesson to this course. Attendance starts counting as soon as students watch it." />;
  if (!data.students.length)
    return <Empty title="No students yet" body="Share the join link. Once students join and watch, you'll see who attended each lesson here." />;

  return <Report course={course} data={data} view={view} setView={setView} />;
};

const Report = ({
  course,
  data,
  view,
  setView,
}: {
  course: CourseDetail;
  data: AttendanceReport;
  view: View;
  setView: (v: View) => void;
}) => {
  const withMatric = course.matricNumber !== "off";

  // record lookup: lesson -> student -> record
  const byLesson = useMemo(() => {
    const map = new Map<string, Map<string, AttendanceRecord>>();
    for (const r of data.records) {
      if (!map.has(r.lesson)) map.set(r.lesson, new Map());
      map.get(r.lesson)!.set(r.student, r);
    }
    return map;
  }, [data.records]);

  const attendedBy = (studentId: string) =>
    data.lessons.filter((l) => byLesson.get(l._id)?.get(studentId)?.attended).length;
  const attendedIn = (lessonId: string) =>
    data.students.filter((s) => byLesson.get(lessonId)?.get(s.student)?.attended).length;

  const totalSlots = data.lessons.length * data.students.length;
  const totalAttended = data.records.filter((r) => r.attended).length;
  const rate = totalSlots ? Math.round((totalAttended / totalSlots) * 100) : 0;
  const latest = data.lessons[data.lessons.length - 1];

  const downloadRegister = () => {
    const header = [
      "Full name",
      "Email",
      ...(withMatric ? ["Matric number"] : []),
      ...data.lessons.map((l, i) => `Lesson ${i + 1}: ${l.title} (% watched)`),
      "Lessons attended",
      "Attendance rate",
    ];
    const rows = data.students.map((s) => {
      const n = attendedBy(s.student);
      return [
        s.fullName,
        s.email,
        ...(withMatric ? [s.matricNumber] : []),
        ...data.lessons.map((l) => byLesson.get(l._id)?.get(s.student)?.percent ?? 0),
        `${n} of ${data.lessons.length}`,
        `${Math.round((n / data.lessons.length) * 100)}%`,
      ];
    });
    saveCsv(`${slug(course)}_attendance_register.csv`, header, rows);
  };

  return (
    <Box>
      <SimpleGrid columns={{ base: 1, sm: 3 }} spacing="4" mb="5">
        <StatCard label="Attendance rate" value={`${rate}%`} hint={`Across ${data.lessons.length} lessons`} />
        <StatCard
          label="Latest lesson"
          value={`${attendedIn(latest._id)} of ${data.students.length}`}
          hint={`attended “${latest.title}”`}
        />
        <StatCard label="Counts as attended" value={`${data.threshold}%`} hint="of a lesson watched, not skipped" />
      </SimpleGrid>

      <Flex justify="space-between" align="center" gap="3" mb="4" wrap="wrap">
        <HStack bg="ink.50" p="1" borderRadius="full" spacing="1">
          {(
            [
              ["lesson", "By lesson"],
              ["register", "Register"],
            ] as [View, string][]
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
        <Button variant="soft" size="sm" leftIcon={<HiOutlineArrowDownTray />} onClick={downloadRegister}>
          Download register (CSV)
        </Button>
      </Flex>

      {view === "lesson" ? (
        <ByLesson course={course} data={data} byLesson={byLesson} attendedIn={attendedIn} />
      ) : (
        <Register course={course} data={data} byLesson={byLesson} attendedBy={attendedBy} />
      )}
    </Box>
  );
};

const ByLesson = ({
  course,
  data,
  byLesson,
  attendedIn,
}: {
  course: CourseDetail;
  data: AttendanceReport;
  byLesson: Map<string, Map<string, AttendanceRecord>>;
  attendedIn: (lessonId: string) => number;
}) => {
  const withMatric = course.matricNumber !== "off";
  const [lessonId, setLessonId] = useState(data.lessons[data.lessons.length - 1]._id);
  const [filter, setFilter] = useState<Filter>("all");
  const [q, setQ] = useState("");

  const lessonIndex = Math.max(0, data.lessons.findIndex((l) => l._id === lessonId));
  const lesson = data.lessons[lessonIndex];
  const records = byLesson.get(lesson._id) ?? new Map<string, AttendanceRecord>();

  const counts = useMemo(() => {
    const c = { all: data.students.length, attended: 0, partial: 0, none: 0 };
    for (const s of data.students) c[statusOf(records.get(s.student))]++;
    return c;
  }, [data.students, records]);

  const rows = useMemo(() => {
    const term = q.trim().toLowerCase();
    return data.students
      .filter((s) => filter === "all" || statusOf(records.get(s.student)) === filter)
      .filter((s) => !term || [s.fullName, s.email, s.matricNumber].some((v) => v?.toLowerCase().includes(term)))
      .sort((a, b) => (records.get(b.student)?.percent ?? 0) - (records.get(a.student)?.percent ?? 0));
  }, [data.students, records, filter, q]);

  const downloadLesson = () => {
    const header = [
      "Full name",
      "Email",
      ...(withMatric ? ["Matric number"] : []),
      "% watched",
      "Status",
      "Attended on",
      "First watched",
      "Last watched",
      "Viewing sessions",
    ];
    const label = { attended: "Attended", partial: "Partly watched", none: "Not started", all: "" };
    const out = data.students.map((s) => {
      const r = records.get(s.student);
      return [
        s.fullName,
        s.email,
        ...(withMatric ? [s.matricNumber] : []),
        r?.percent ?? 0,
        label[statusOf(r)],
        fmtDate(r?.attendedAt),
        fmtDateTime(r?.firstViewedAt),
        fmtDateTime(r?.lastViewedAt),
        r?.sessions ?? 0,
      ];
    });
    saveCsv(`${slug(course)}_lesson_${lessonIndex + 1}_attendance.csv`, header, out);
  };

  return (
    <Grid templateColumns={{ base: "1fr", lg: "280px 1fr" }} gap="5" alignItems="start">
      {/* Lesson list */}
      <Box bg="white" borderRadius="2xl" border="1px solid" borderColor="ink.100" boxShadow="card" overflow="hidden" maxH={{ lg: "560px" }} overflowY="auto">
        {data.lessons.map((l, i) => {
          const n = attendedIn(l._id);
          const pct = Math.round((n / data.students.length) * 100);
          const on = l._id === lesson._id;
          return (
            <Box
              key={l._id}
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
                setLessonId(l._id);
                setFilter("all");
              }}
            >
              <Text fontSize="xs" color="ink.500">
                Lesson {i + 1} · {fmtDate(l.createdAt)}
              </Text>
              <Text fontSize="sm" fontWeight={600} color="ink.900" noOfLines={1}>
                {l.title}
              </Text>
              <Flex align="center" gap="2" mt="1.5">
                <Progress value={pct} size="xs" flex="1" borderRadius="full" colorScheme={pct >= 80 ? "green" : pct >= 50 ? "yellow" : "red"} />
                <Text fontSize="xs" color="ink.600" flexShrink={0}>
                  {n}/{data.students.length}
                </Text>
              </Flex>
            </Box>
          );
        })}
      </Box>

      {/* Students for the chosen lesson */}
      <Box minW="0">
        <Flex justify="space-between" align={{ base: "flex-start", md: "center" }} gap="3" mb="3" direction={{ base: "column", md: "row" }}>
          <Box minW="0">
            <Text fontSize="xs" color="ink.500">
              Lesson {lessonIndex + 1}
            </Text>
            <Text fontWeight={700} color="ink.900" noOfLines={1}>
              {lesson.title}
            </Text>
          </Box>
          <Button size="sm" variant="ghost" leftIcon={<HiOutlineArrowDownTray />} onClick={downloadLesson} flexShrink={0}>
            This lesson (CSV)
          </Button>
        </Flex>

        <Flex gap="2" mb="3" wrap="wrap" align="center">
          {(
            [
              ["all", "All"],
              ["attended", "Attended"],
              ["partial", "Partly watched"],
              ["none", "Not started"],
            ] as [Filter, string][]
          ).map(([id, label]) => (
            <Button
              key={id}
              size="xs"
              borderRadius="full"
              px="3"
              variant={filter === id ? "solid" : "outline"}
              colorScheme={filter === id ? "brand" : "gray"}
              onClick={() => setFilter(id)}
            >
              {label} · {counts[id]}
            </Button>
          ))}
          <InputGroup size="sm" maxW={{ md: "220px" }} ml={{ md: "auto" }}>
            <InputLeftElement pointerEvents="none" color="ink.400">
              <HiOutlineMagnifyingGlass />
            </InputLeftElement>
            <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search students" borderRadius="full" />
          </InputGroup>
        </Flex>

        <Box bg="white" borderRadius="2xl" border="1px solid" borderColor="ink.100" boxShadow="card" overflow="hidden">
          <TableContainer>
            <Table size="sm">
              <Thead bg="ink.50">
                <Tr>
                  <Th py="3">Student</Th>
                  {withMatric && <Th>Matric no.</Th>}
                  <Th>Watched</Th>
                  <Th>Status</Th>
                  <Th>Last watched</Th>
                </Tr>
              </Thead>
              <Tbody>
                {rows.map((s) => {
                  const r = records.get(s.student);
                  return (
                    <Tr key={s._id}>
                      <Td py="3">
                        <Flex align="center" gap="3">
                          <Avatar size="sm" name={s.fullName} src={s.photoURL} />
                          <Box minW="0">
                            <Text fontWeight={600} fontSize="sm" color="ink.900">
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
                        <Flex align="center" gap="2" minW="120px">
                          <Progress value={r?.percent ?? 0} size="xs" flex="1" borderRadius="full" colorScheme={r?.attended ? "green" : "purple"} />
                          <Text fontSize="xs" color="ink.700" w="34px" textAlign="right">
                            {r?.percent ?? 0}%
                          </Text>
                        </Flex>
                      </Td>
                      <Td>
                        <StatusBadge record={r} />
                      </Td>
                      <Td fontSize="xs" color="ink.600">
                        {r ? fmtDateTime(r.lastViewedAt) : "—"}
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
      </Box>
    </Grid>
  );
};

const Register = ({
  course,
  data,
  byLesson,
  attendedBy,
}: {
  course: CourseDetail;
  data: AttendanceReport;
  byLesson: Map<string, Map<string, AttendanceRecord>>;
  attendedBy: (studentId: string) => number;
}) => {
  const withMatric = course.matricNumber !== "off";
  const cell = (s: AttendanceStudent, lessonId: string) => {
    const r = byLesson.get(lessonId)?.get(s.student);
    if (r?.attended)
      return (
        <Tooltip label={`${r.percent}% watched`} hasArrow>
          <Circle size="24px" bg="green.100" color="green.700" mx="auto">
            <Icon as={HiCheck} boxSize={3.5} />
          </Circle>
        </Tooltip>
      );
    if (r?.percent)
      return (
        <Text fontSize="xs" fontWeight={600} color="yellow.700" textAlign="center">
          {r.percent}%
        </Text>
      );
    return (
      <Text fontSize="xs" color="ink.300" textAlign="center">
        —
      </Text>
    );
  };

  return (
    <Box bg="white" borderRadius="2xl" border="1px solid" borderColor="ink.100" boxShadow="card" overflow="hidden">
      <TableContainer>
        <Table size="sm">
          <Thead bg="ink.50">
            <Tr>
              <Th position="sticky" left="0" bg="ink.50" zIndex={1} py="3" minW="200px">
                Student
              </Th>
              {data.lessons.map((l, i) => (
                <Th key={l._id} textAlign="center" px="2">
                  <Tooltip label={l.title} hasArrow>
                    <span>L{i + 1}</span>
                  </Tooltip>
                </Th>
              ))}
              <Th isNumeric>Total</Th>
            </Tr>
          </Thead>
          <Tbody>
            {data.students.map((s) => {
              const n = attendedBy(s.student);
              const pct = Math.round((n / data.lessons.length) * 100);
              return (
                <Tr key={s._id}>
                  <Td position="sticky" left="0" bg="white" zIndex={1} py="2.5">
                    <Text fontSize="sm" fontWeight={600} color="ink.900" noOfLines={1}>
                      {s.fullName}
                    </Text>
                    <Text fontSize="xs" color="ink.500" noOfLines={1}>
                      {withMatric && s.matricNumber ? s.matricNumber : s.email}
                    </Text>
                  </Td>
                  {data.lessons.map((l) => (
                    <Td key={l._id} px="2">
                      {cell(s, l._id)}
                    </Td>
                  ))}
                  <Td isNumeric>
                    <Text fontSize="sm" fontWeight={700} color={pct >= 80 ? "green.600" : pct >= 50 ? "yellow.700" : "red.500"}>
                      {n}/{data.lessons.length}
                    </Text>
                  </Td>
                </Tr>
              );
            })}
          </Tbody>
        </Table>
      </TableContainer>
      <Flex gap="4" px="4" py="3" borderTop="1px solid" borderColor="ink.100" fontSize="xs" color="ink.500" wrap="wrap">
        <HStack spacing="1.5">
          <Circle size="14px" bg="green.100" color="green.700">
            <Icon as={HiCheck} boxSize={2.5} />
          </Circle>
          <Text>Attended ({data.threshold}%+ watched)</Text>
        </HStack>
        <Text>
          <Text as="span" color="yellow.700" fontWeight={600}>
            45%
          </Text>{" "}
          Partly watched
        </Text>
        <Text>— Not started</Text>
      </Flex>
    </Box>
  );
};

export default AttendancePanel;
