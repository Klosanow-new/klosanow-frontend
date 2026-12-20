import { Link, useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import {
  Box,
  Button,
  Circle,
  Flex,
  Icon,
  IconButton,
  Image,
  Menu,
  MenuButton,
  MenuItem,
  MenuList,
  Progress,
  Text,
  useDisclosure,
} from "@chakra-ui/react";
import {
  HiEllipsisVertical,
  HiOutlineCheckCircle,
  HiOutlineClipboardDocumentCheck,
  HiOutlineArrowUturnLeft,
  HiOutlineLink,
  HiOutlinePlayCircle,
  HiOutlinePlus,
  HiOutlineRectangleStack,
  HiPlay,
} from "react-icons/hi2";
import toast from "react-hot-toast";
import { CourseDetail, LessonProgress, apiError, moveLessonToCourse } from "src/api-endpoints/courses";
import { createLessonPagePath, lessonQuizBuilderUrl, shareableLessonUrl, takeQuizUrl, watchLessonPageUrl } from "src/data/pageUrl";
import AddExistingLessonsModal from "./AddExistingLessonsModal";

/** Quiz status on a lesson row: draft/published for tutors, score for students. */
const QuizTag = ({ course, lessonId, isTutor }: { course: CourseDetail; lessonId: string; isTutor: boolean }) => {
  const q = course.quizzes?.[lessonId];
  if (!q) return null;
  const label = isTutor
    ? `Quiz · ${q.status === "published" ? "Published" : "Draft"}`
    : q.best
    ? `Quiz · ${q.best.percent}%`
    : "Quiz ready";
  const color = isTutor
    ? q.status === "published"
      ? "green.600"
      : "ink.500"
    : q.best
    ? q.best.passed
      ? "green.600"
      : "orange.600"
    : "brand.600";
  return (
    <Flex
      as={Link}
      to={isTutor ? lessonQuizBuilderUrl(course._id, lessonId) : takeQuizUrl(lessonId)}
      align="center"
      gap="1"
      mt="1.5"
      fontSize="xs"
      fontWeight={600}
      color={color}
      _hover={{ textDecoration: "underline" }}
    >
      <Icon as={HiOutlineClipboardDocumentCheck} boxSize={4} />
      {label}
    </Flex>
  );
};

/** A student's own standing on one lesson. */
const LessonStatus = ({ progress }: { progress?: LessonProgress }) => {
  if (progress?.attended)
    return (
      <Flex align="center" gap="1" mt="1.5" color="green.600" fontSize="xs" fontWeight={600}>
        <Icon as={HiOutlineCheckCircle} boxSize={4} />
        Attended
      </Flex>
    );
  if (!progress?.percent)
    return (
      <Text fontSize="xs" color="ink.400" mt="1.5">
        Not started
      </Text>
    );
  return (
    <Flex align="center" gap="2" mt="1.5" maxW="220px">
      <Progress value={progress.percent} size="xs" colorScheme="purple" borderRadius="full" flex="1" />
      <Text fontSize="xs" color="ink.500" flexShrink={0}>
        {progress.percent}% watched
      </Text>
    </Flex>
  );
};

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });

export const newLessonForCourseUrl = (courseId: string) => `${createLessonPagePath}?course=${courseId}`;

const LessonsPanel = ({ course }: { course: CourseDetail }) => {
  const isTutor = course.role === "tutor";
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const picker = useDisclosure();

  const removeFromCourse = async (lessonId: string) => {
    try {
      await moveLessonToCourse(lessonId, null);
      await queryClient.invalidateQueries(["courses"]);
      toast.success("Lesson removed from the course. It's still in My lessons.");
    } catch (e) {
      toast.error(apiError(e));
    }
  };

  const copyLessonLink = async (lessonId: string) => {
    try {
      await navigator.clipboard.writeText(shareableLessonUrl(lessonId));
      toast.success("Lesson link copied");
    } catch {
      toast.error("Couldn't copy the link");
    }
  };

  if (!course.lessons.length) {
    return (
      <Flex direction="column" align="center" textAlign="center" gap="3" py="14" px="6" bg="white" border="1px dashed" borderColor="ink.200" borderRadius="2xl">
        <Circle size="64px" bg="brand.50" color="brand.600">
          <Icon as={HiOutlinePlayCircle} boxSize={7} />
        </Circle>
        <Text fontWeight={700} color="ink.900" fontSize="lg" mt="1">
          {isTutor ? "Add the first lesson" : "No lessons yet"}
        </Text>
        <Text fontSize="sm" color="ink.500" maxW="380px">
          {isTutor
            ? "Record a new lesson for this course, or move lessons you've already made into it."
            : "Your tutor hasn't published any lessons yet. You'll be notified when they do."}
        </Text>
        {isTutor && (
          <Flex gap="3" mt="2" wrap="wrap" justify="center">
            <Button colorScheme="brand" leftIcon={<HiOutlinePlus />} onClick={() => navigate(newLessonForCourseUrl(course._id))}>
              New lesson
            </Button>
            <Button variant="soft" leftIcon={<HiOutlineRectangleStack />} onClick={picker.onOpen}>
              Add existing lessons
            </Button>
          </Flex>
        )}
        {isTutor && <AddExistingLessonsModal courseId={course._id} isOpen={picker.isOpen} onClose={picker.onClose} />}
      </Flex>
    );
  }

  return (
    <Box>
      {isTutor && (
        <Flex justify="flex-end" gap="3" mb="4" wrap="wrap">
          <Button size="sm" variant="soft" leftIcon={<HiOutlineRectangleStack />} onClick={picker.onOpen}>
            Add existing lessons
          </Button>
          <Button size="sm" colorScheme="brand" leftIcon={<HiOutlinePlus />} onClick={() => navigate(newLessonForCourseUrl(course._id))}>
            New lesson
          </Button>
        </Flex>
      )}
      <Box bg="white" borderRadius="2xl" border="1px solid" borderColor="ink.100" boxShadow="card" overflow="hidden">
        {course.lessons.map((lesson, i) => (
          <Flex
            key={lesson._id}
            align="center"
            gap={{ base: 3, md: 4 }}
            px={{ base: 3, md: 5 }}
            py="3.5"
            borderTop={i ? "1px solid" : "none"}
            borderColor="ink.100"
            _hover={{ bg: "ink.50" }}
            transition="background 0.15s ease"
          >
            <Text w="6" textAlign="center" fontSize="sm" fontWeight={700} color="ink.400" flexShrink={0} display={{ base: "none", sm: "block" }}>
              {i + 1}
            </Text>
            <Box
              as={Link}
              to={watchLessonPageUrl(lesson._id)}
              position="relative"
              w={{ base: "88px", md: "120px" }}
              h={{ base: "52px", md: "68px" }}
              borderRadius="lg"
              overflow="hidden"
              flexShrink={0}
              bg="ink.100"
              role="group"
            >
              {lesson.thumbnailUrl && <Image src={lesson.thumbnailUrl} alt="" w="full" h="full" objectFit="cover" />}
              <Flex position="absolute" inset="0" align="center" justify="center" bg="blackAlpha.300" opacity={0} _groupHover={{ opacity: 1 }} transition="opacity 0.15s">
                <Icon as={HiPlay} color="white" boxSize={6} />
              </Flex>
            </Box>
            <Box flex="1" minW="0">
              <Text as={Link} to={watchLessonPageUrl(lesson._id)} fontWeight={600} color="ink.900" noOfLines={1} _hover={{ color: "brand.600" }}>
                {lesson.title}
              </Text>
              <Text fontSize="xs" color="ink.500" mt="0.5">
                Lesson {i + 1} · {formatDate(lesson.createdAt)}
              </Text>
              <Flex gap="3" align="center" wrap="wrap">
                {!isTutor && <LessonStatus progress={course.progress?.[lesson._id]} />}
                <QuizTag course={course} lessonId={lesson._id} isTutor={isTutor} />
              </Flex>
            </Box>
            <Button
              as={Link}
              to={watchLessonPageUrl(lesson._id)}
              size="sm"
              variant={isTutor ? "ghost" : "soft"}
              leftIcon={<HiOutlinePlayCircle />}
              display={{ base: "none", sm: "inline-flex" }}
            >
              {!isTutor && course.progress?.[lesson._id] && !course.progress[lesson._id].attended ? "Continue" : "Watch"}
            </Button>
            {isTutor && (
              <Menu placement="bottom-end">
                <MenuButton as={IconButton} aria-label="Lesson options" icon={<HiEllipsisVertical />} variant="ghost" size="sm" />
                <MenuList fontSize="sm">
                  <MenuItem icon={<HiOutlineClipboardDocumentCheck />} as={Link} to={lessonQuizBuilderUrl(course._id, lesson._id)}>
                    {course.quizzes?.[lesson._id] ? "Edit quiz" : "Create quiz"}
                  </MenuItem>
                  <MenuItem icon={<HiOutlineLink />} onClick={() => copyLessonLink(lesson._id)}>
                    Copy lesson link
                  </MenuItem>
                  <MenuItem icon={<HiOutlineArrowUturnLeft />} onClick={() => removeFromCourse(lesson._id)}>
                    Remove from course
                  </MenuItem>
                </MenuList>
              </Menu>
            )}
          </Flex>
        ))}
      </Box>
      {isTutor && <AddExistingLessonsModal courseId={course._id} isOpen={picker.isOpen} onClose={picker.onClose} />}
    </Box>
  );
};

export default LessonsPanel;
