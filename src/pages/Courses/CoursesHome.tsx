import { Link, useSearchParams } from "react-router-dom";
import { useIsStudent } from "src/utils/accountType";
import { useQuery } from "@tanstack/react-query";
import {
  Box,
  Button,
  Circle,
  Flex,
  Heading,
  Icon,
  SimpleGrid,
  Skeleton,
  Text,
} from "@chakra-ui/react";
import { HiOutlineAcademicCap, HiOutlinePlus, HiOutlineLink } from "react-icons/hi2";
import {
  COURSES_KEY,
  ENROLLED_KEY,
  getEnrolledCourses,
  getMyCourses,
} from "src/api-endpoints/courses";
import { newCoursePagePath } from "src/data/pageUrl";
import CourseCard from "./components/CourseCard";

type Tab = "teaching" | "enrolled";

const EmptyCourses = ({ tab }: { tab: Tab }) => (
  <Flex
    direction="column"
    align="center"
    textAlign="center"
    gap="3"
    py="16"
    px="6"
    bg="white"
    border="1px dashed"
    borderColor="ink.200"
    borderRadius="2xl"
  >
    <Circle size="72px" bg="brand.50" color="brand.600">
      <Icon as={tab === "teaching" ? HiOutlineAcademicCap : HiOutlineLink} boxSize={8} />
    </Circle>
    <Text fontSize="lg" fontWeight={700} color="ink.900" mt="2">
      {tab === "teaching" ? "Create your first course" : "No courses yet"}
    </Text>
    <Text fontSize="sm" color="ink.500" maxW="420px">
      {tab === "teaching"
        ? "A course is your classroom, for example EDU 101. Add lessons to it, share one join link with your students, and see who's enrolled."
        : "When a tutor shares a course link with you, open it to join. The course will show up here."}
    </Text>
    {tab === "teaching" && (
      <Button as={Link} to={newCoursePagePath} colorScheme="brand" leftIcon={<HiOutlinePlus />} mt="2">
        New course
      </Button>
    )}
  </Flex>
);

const CoursesHome = () => {
  const [params, setParams] = useSearchParams();
  const isStudent = useIsStudent();
  const teaching = useQuery({ queryKey: COURSES_KEY, queryFn: getMyCourses, enabled: !isStudent });
  const enrolled = useQuery({ queryKey: ENROLLED_KEY, queryFn: getEnrolledCourses });

  // Default to the list that has something in it.
  const requested = params.get("tab") as Tab | null;
  const tab: Tab = isStudent
    ? "enrolled"
    : requested ??
      (!teaching.data?.length && enrolled.data?.length ? "enrolled" : "teaching");
  const active = tab === "teaching" ? teaching : enrolled;

  return (
    <Box w="full" maxW="1280px" mx="auto" px={{ base: "4", md: "6", xl: "8" }} py={{ base: "5", md: "8" }}>
      <Flex
        align={{ base: "flex-start", md: "center" }}
        justify="space-between"
        direction={{ base: "column", md: "row" }}
        gap="4"
        mb={{ base: "6", md: "8" }}
      >
        <Box>
          <Heading as="h1" fontSize={{ base: "2xl", md: "3xl" }}>
            {isStudent ? "My courses" : "Courses"}
          </Heading>
          <Text color="ink.500" fontSize="sm" mt="1">
            {isStudent
              ? "The courses you've joined. Open one to watch its lessons and take its quizzes."
              : "Organise lessons into courses and share them with your students."}
          </Text>
        </Box>
        {!isStudent && (
        <Flex gap="3" align="center" w={{ base: "full", md: "auto" }} justify="space-between">
          <Flex role="tablist" bg="ink.100" p="1" borderRadius="full" gap="1">
            {(
              [
                { id: "teaching", label: "Teaching", n: teaching.data?.length },
                { id: "enrolled", label: "Enrolled", n: enrolled.data?.length },
              ] as const
            ).map((t) => {
              const on = tab === t.id;
              return (
                <Box
                  key={t.id}
                  as="button"
                  type="button"
                  role="tab"
                  aria-selected={on}
                  onClick={() => setParams({ tab: t.id }, { replace: true })}
                  px="4"
                  py="1.5"
                  borderRadius="full"
                  fontSize="sm"
                  fontWeight={on ? 700 : 500}
                  color={on ? "ink.900" : "ink.500"}
                  bg={on ? "white" : "transparent"}
                  boxShadow={on ? "sm" : "none"}
                >
                  {t.label}
                  {t.n ? ` · ${t.n}` : ""}
                </Box>
              );
            })}
          </Flex>
          <Button as={Link} to={newCoursePagePath} colorScheme="brand" leftIcon={<HiOutlinePlus />}>
            New course
          </Button>
        </Flex>
        )}
      </Flex>

      {active.isLoading ? (
        <SimpleGrid columns={{ base: 1, sm: 2, xl: 3 }} spacing="5">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} h="300px" borderRadius="2xl" />
          ))}
        </SimpleGrid>
      ) : active.isError ? (
        <Text color="red.500" py="10" textAlign="center">
          Couldn't load your courses. Check your connection and refresh.
        </Text>
      ) : !active.data?.length ? (
        <EmptyCourses tab={tab} />
      ) : (
        <SimpleGrid columns={{ base: 1, sm: 2, xl: 3 }} spacing="5">
          {active.data.map((c) => (
            <CourseCard key={c._id} course={c} as={tab === "teaching" ? "tutor" : "student"} />
          ))}
        </SimpleGrid>
      )}
    </Box>
  );
};

export default CoursesHome;
