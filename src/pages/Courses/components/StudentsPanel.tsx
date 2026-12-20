import { useMemo, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertDialog,
  AlertDialogBody,
  AlertDialogContent,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogOverlay,
  Avatar,
  Box,
  Button,
  Circle,
  Flex,
  Icon,
  IconButton,
  Input,
  InputGroup,
  InputLeftElement,
  Progress,
  Skeleton,
  Table,
  TableContainer,
  Tbody,
  Td,
  Text,
  Th,
  Thead,
  Tr,
} from "@chakra-ui/react";
import { HiOutlineArrowDownTray, HiOutlineMagnifyingGlass, HiOutlineUserMinus, HiOutlineUsers } from "react-icons/hi2";
import toast from "react-hot-toast";
import { CourseDetail, Enrolment, apiError, getCourseStudents, removeCourseStudent, studentsKey } from "src/api-endpoints/courses";

const csvCell = (v: string) => `"${String(v ?? "").replace(/"/g, '""')}"`;

const downloadCsv = (course: CourseDetail, rows: Enrolment[]) => {
  const withMatric = course.matricNumber !== "off";
  const header = ["Full name", "Email", ...(withMatric ? ["Matric number"] : []), "Joined", "Lessons attended", "Lessons in course"];
  const lines = rows.map((r) =>
    [
      r.fullName,
      r.email,
      ...(withMatric ? [r.matricNumber] : []),
      new Date(r.createdAt).toISOString().slice(0, 10),
      String(r.attended ?? 0),
      String(r.lessonCount ?? course.lessonCount),
    ]
      .map(csvCell)
      .join(","),
  );
  const blob = new Blob(["\ufeff" + [header.map(csvCell).join(","), ...lines].join("\r\n")], { type: "text/csv;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `${(course.code || course.title).replace(/[^\w-]+/g, "_")}_students.csv`;
  a.click();
  URL.revokeObjectURL(a.href);
};

const AttendedCell = ({ attended, total }: { attended: number; total: number }) => {
  if (!total) return <Text fontSize="sm" color="ink.400">No lessons yet</Text>;
  const pct = Math.round((attended / total) * 100);
  return (
    <Box minW="110px">
      <Text fontSize="sm" color="ink.800" fontWeight={600}>
        {attended} of {total}
      </Text>
      <Progress value={pct} size="xs" mt="1" borderRadius="full" colorScheme={pct >= 80 ? "green" : pct >= 50 ? "yellow" : "red"} />
    </Box>
  );
};

const StudentsPanel = ({ course }: { course: CourseDetail }) => {
  const queryClient = useQueryClient();
  const [q, setQ] = useState("");
  const [toRemove, setToRemove] = useState<Enrolment | null>(null);
  const [removing, setRemoving] = useState(false);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const withMatric = course.matricNumber !== "off";

  const students = useQuery({ queryKey: studentsKey(course._id), queryFn: () => getCourseStudents(course._id) });

  const rows = useMemo(() => {
    const term = q.trim().toLowerCase();
    const all = students.data ?? [];
    return term
      ? all.filter((s) => [s.fullName, s.email, s.matricNumber].some((v) => v?.toLowerCase().includes(term)))
      : all;
  }, [students.data, q]);

  const confirmRemove = async () => {
    if (!toRemove) return;
    setRemoving(true);
    try {
      await removeCourseStudent(course._id, toRemove._id);
      await queryClient.invalidateQueries(["courses"]);
      toast.success(`${toRemove.fullName} was removed`);
      setToRemove(null);
    } catch (e) {
      toast.error(apiError(e));
    } finally {
      setRemoving(false);
    }
  };

  if (students.isLoading) return <Skeleton h="240px" borderRadius="2xl" />;

  if (!students.data?.length) {
    return (
      <Flex direction="column" align="center" textAlign="center" gap="3" py="14" px="6" bg="white" border="1px dashed" borderColor="ink.200" borderRadius="2xl">
        <Circle size="64px" bg="brand.50" color="brand.600">
          <Icon as={HiOutlineUsers} boxSize={7} />
        </Circle>
        <Text fontWeight={700} color="ink.900" fontSize="lg" mt="1">
          No students yet
        </Text>
        <Text fontSize="sm" color="ink.500" maxW="380px">
          Share the join link above. Each student who joins shows up here with their name, email
          {withMatric ? " and matric number" : ""}.
        </Text>
      </Flex>
    );
  }

  return (
    <Box>
      <Flex gap="3" mb="4" direction={{ base: "column", sm: "row" }} justify="space-between">
        <InputGroup maxW={{ sm: "320px" }}>
          <InputLeftElement pointerEvents="none" color="ink.400">
            <HiOutlineMagnifyingGlass />
          </InputLeftElement>
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder={withMatric ? "Search name, email or matric no." : "Search name or email"} />
        </InputGroup>
        <Button variant="soft" leftIcon={<HiOutlineArrowDownTray />} onClick={() => downloadCsv(course, students.data!)}>
          Download CSV
        </Button>
      </Flex>

      <Box bg="white" borderRadius="2xl" border="1px solid" borderColor="ink.100" boxShadow="card" overflow="hidden">
        <TableContainer>
          <Table size="md">
            <Thead bg="ink.50">
              <Tr>
                <Th>Student</Th>
                {withMatric && <Th>Matric no.</Th>}
                <Th>Attended</Th>
                <Th>Joined</Th>
                <Th w="1%" />
              </Tr>
            </Thead>
            <Tbody>
              {rows.map((s) => (
                <Tr key={s._id} _hover={{ bg: "ink.50" }}>
                  <Td>
                    <Flex align="center" gap="3">
                      <Avatar size="sm" name={s.fullName} src={s.student?.photoURL} />
                      <Box minW="0">
                        <Text fontWeight={600} color="ink.900" fontSize="sm">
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
                    <AttendedCell attended={s.attended ?? 0} total={s.lessonCount ?? course.lessonCount} />
                  </Td>
                  <Td fontSize="sm" color="ink.600">
                    {new Date(s.createdAt).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" })}
                  </Td>
                  <Td>
                    <IconButton aria-label={`Remove ${s.fullName}`} icon={<HiOutlineUserMinus />} size="sm" variant="ghost" color="ink.500" onClick={() => setToRemove(s)} />
                  </Td>
                </Tr>
              ))}
            </Tbody>
          </Table>
        </TableContainer>
        {!rows.length && (
          <Text textAlign="center" color="ink.500" fontSize="sm" py="8">
            No students match “{q}”.
          </Text>
        )}
      </Box>
      <Text fontSize="xs" color="ink.500" mt="3">
        {students.data.length} {students.data.length === 1 ? "student" : "students"} enrolled
      </Text>

      <AlertDialog isOpen={!!toRemove} leastDestructiveRef={cancelRef} onClose={() => setToRemove(null)} isCentered>
        <AlertDialogOverlay>
          <AlertDialogContent borderRadius="2xl">
            <AlertDialogHeader>Remove {toRemove?.fullName}?</AlertDialogHeader>
            <AlertDialogBody color="ink.600">
              They'll lose access to this course's lessons. They can join again with the link unless you reset it.
            </AlertDialogBody>
            <AlertDialogFooter gap="3">
              <Button ref={cancelRef} variant="ghost" onClick={() => setToRemove(null)}>
                Cancel
              </Button>
              <Button colorScheme="red" isLoading={removing} onClick={confirmRemove}>
                Remove
              </Button>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialogOverlay>
      </AlertDialog>
    </Box>
  );
};

export default StudentsPanel;
