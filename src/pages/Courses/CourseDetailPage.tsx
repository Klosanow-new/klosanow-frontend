import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertDialog,
  AlertDialogBody,
  AlertDialogContent,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogOverlay,
  Avatar,
  Badge,
  Box,
  Button,
  Flex,
  Heading,
  HStack,
  Icon,
  IconButton,
  Menu,
  MenuButton,
  MenuItem,
  MenuList,
  Skeleton,
  Stack,
  Switch,
  Text,
} from "@chakra-ui/react";
import {
  HiArrowLeft,
  HiEllipsisVertical,
  HiOutlineArrowRightOnRectangle,
  HiOutlineEnvelope,
  HiOutlineLockClosed,
  HiOutlinePencilSquare,
  HiOutlinePlayCircle,
  HiOutlinePlus,
  HiOutlineUsers,
} from "react-icons/hi2";
import toast from "react-hot-toast";
import { apiError, courseKey, getCourse, leaveCourse, setCourseEmails } from "src/api-endpoints/courses";
import { coursesPagePath, editCoursePageUrl } from "src/data/pageUrl";
import CourseCover from "./components/CourseCover";
import ShareLinkCard from "./components/ShareLinkCard";
import LessonsPanel, { newLessonForCourseUrl } from "./components/LessonsPanel";
import StudentsPanel from "./components/StudentsPanel";
import SettingsPanel from "./components/SettingsPanel";
import AttendancePanel from "./components/AttendancePanel";
import AssessmentsPanel from "./components/AssessmentsPanel";
import AnnouncementsPanel from "./components/AnnouncementsPanel";
import QAPanel from "./components/QAPanel";

type Tab = "lessons" | "announcements" | "qa" | "students" | "attendance" | "assessments" | "settings";

const Stat = ({ icon, value, label }: { icon: any; value: number; label: string }) => (
  <HStack spacing="2" color="ink.600" fontSize="sm">
    <Icon as={icon} boxSize={4} color="ink.400" />
    <Text>
      <Text as="span" fontWeight={700} color="ink.900">
        {value}
      </Text>{" "}
      {label}
    </Text>
  </HStack>
);

const CourseDetailPage = () => {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [params, setParams] = useSearchParams();
  const [leaving, setLeaving] = useState(false);
  const [confirmLeave, setConfirmLeave] = useState(false);
  const cancelRef = useRef<HTMLButtonElement>(null);

  const { data: course, isLoading, error } = useQuery({
    queryKey: courseKey(id),
    queryFn: () => getCourse(id),
    retry: false,
  });

  const tab = (params.get("tab") as Tab) || "lessons";

  const emailsOn = course?.enrolment?.emailUpdates !== false;
  const setEmails = async (on: boolean) => {
    try {
      await setCourseEmails(id, on);
      queryClient.setQueryData(courseKey(id), (old: any) =>
        old?.enrolment ? { ...old, enrolment: { ...old.enrolment, emailUpdates: on } } : old,
      );
      toast.success(
        on
          ? "You'll get an email for each new lesson"
          : "Emails for this course are off. New lessons still show in the app.",
      );
    } catch (e) {
      toast.error(apiError(e));
    }
  };

  // The "Stop emails" link in a lesson email: /courses/:id?emails=off
  const emailsParam = params.get("emails");
  useEffect(() => {
    if (emailsParam !== "off" || course?.role !== "student") return;
    const next = new URLSearchParams(params);
    next.delete("emails");
    setParams(next, { replace: true });
    if (emailsOn) setEmails(false);
    else toast.success("Emails for this course are already off");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [emailsParam, course?.role]);
  const setTab = (t: Tab) => setParams(t === "lessons" ? {} : { tab: t }, { replace: true });

  const doLeave = async () => {
    setLeaving(true);
    try {
      await leaveCourse(id);
      await queryClient.invalidateQueries(["courses"]);
      toast.success("You've left the course");
      navigate(coursesPagePath, { replace: true });
    } catch (e) {
      toast.error(apiError(e));
      setLeaving(false);
    }
  };

  const wrap = (children: React.ReactNode) => (
    <Box w="full" maxW="1080px" mx="auto" px={{ base: "4", md: "6", xl: "8" }} py={{ base: "5", md: "8" }}>
      <Button as={Link} to={coursesPagePath} variant="ghost" size="sm" leftIcon={<HiArrowLeft />} mb="4" ml="-2" color="ink.600">
        Courses
      </Button>
      {children}
    </Box>
  );

  if (isLoading) {
    return wrap(
      <Stack spacing="5">
        <Skeleton h="220px" borderRadius="2xl" />
        <Skeleton h="320px" borderRadius="2xl" />
      </Stack>,
    );
  }

  if (error || !course) {
    return wrap(
      <Flex direction="column" align="center" textAlign="center" py="20" gap="3">
        <Icon as={HiOutlineLockClosed} boxSize={10} color="ink.300" />
        <Text fontWeight={700} fontSize="lg">
          {apiError(error, "This course isn't available")}
        </Text>
        <Text color="ink.500" fontSize="sm" maxW="380px">
          If your tutor shared a join link, open that link to enrol.
        </Text>
      </Flex>,
    );
  }

  const isTutor = course.role === "tutor";
  const tabs: { id: Tab; label: string; badge?: number }[] = isTutor
    ? [
        { id: "lessons", label: `Lessons · ${course.lessonCount}` },
        { id: "announcements", label: "Announcements" },
        { id: "qa", label: "Q&A", badge: course.unansweredQuestions },
        { id: "students", label: `Students · ${course.studentCount}` },
        { id: "attendance", label: "Attendance" },
        { id: "assessments", label: "Assessments" },
        { id: "settings", label: "Settings" },
      ]
    : [
        { id: "lessons", label: `Lessons · ${course.lessonCount}` },
        { id: "announcements", label: "Announcements", badge: course.unreadAnnouncements },
        { id: "qa", label: `Q&A${course.questionCount ? ` · ${course.questionCount}` : ""}` },
      ];

  return wrap(
    <>
      {/* Header */}
      <Box bg="white" borderRadius="2xl" border="1px solid" borderColor="ink.100" boxShadow="card" overflow="hidden" mb="5">
        <Flex direction={{ base: "column", md: "row" }}>
          <Box w={{ base: "full", md: "300px" }} minH={{ md: "220px" }} flexShrink={0} display="flex">
            <CourseCover title={course.title} code={course.code} coverUrl={course.coverUrl} h={{ base: "150px", md: "100%" }} />
          </Box>
          <Flex direction="column" p={{ base: 5, md: 7 }} flex="1" minW="0" gap="3">
            <Flex justify="space-between" align="flex-start" gap="3">
              <Box minW="0">
                <HStack spacing="2" mb="2">
                  {course.code && (
                    <Badge colorScheme="purple" borderRadius="md" px="2">
                      {course.code}
                    </Badge>
                  )}
                  {!isTutor && (
                    <Badge colorScheme="green" borderRadius="md" px="2">
                      Enrolled
                    </Badge>
                  )}
                </HStack>
                <Heading as="h1" fontSize={{ base: "2xl", md: "3xl" }} lineHeight="1.15">
                  {course.title}
                </Heading>
              </Box>
              <Menu placement="bottom-end">
                <MenuButton as={IconButton} aria-label="Course options" icon={<HiEllipsisVertical />} variant="ghost" />
                <MenuList fontSize="sm">
                  {isTutor ? (
                    <MenuItem icon={<HiOutlinePencilSquare />} as={Link} to={editCoursePageUrl(course._id)}>
                      Edit details
                    </MenuItem>
                  ) : (
                    <>
                      <MenuItem icon={<HiOutlineEnvelope />} closeOnSelect={false} onClick={() => setEmails(!emailsOn)}>
                        <Flex align="center" justify="space-between" gap="4">
                          Email me new lessons
                          <Switch size="sm" colorScheme="purple" isChecked={emailsOn} pointerEvents="none" />
                        </Flex>
                      </MenuItem>
                      <MenuItem icon={<HiOutlineArrowRightOnRectangle />} color="red.600" onClick={() => setConfirmLeave(true)}>
                        Leave course
                      </MenuItem>
                    </>
                  )}
                </MenuList>
              </Menu>
            </Flex>
            {course.description && (
              <Text color="ink.600" fontSize="sm" whiteSpace="pre-line" noOfLines={4}>
                {course.description}
              </Text>
            )}
            <Box flex="1" />
            <Flex gap={{ base: 3, md: 6 }} wrap="wrap" align="center" pt="2">
              <HStack spacing="2">
                <Avatar size="xs" name={course.tutor.name} src={course.tutor.photoURL} />
                <Text fontSize="sm" color="ink.700" fontWeight={600}>
                  {isTutor ? "You" : course.tutor.name}
                </Text>
              </HStack>
              <Stat icon={HiOutlinePlayCircle} value={course.lessonCount} label={course.lessonCount === 1 ? "lesson" : "lessons"} />
              {isTutor && <Stat icon={HiOutlineUsers} value={course.studentCount} label={course.studentCount === 1 ? "student" : "students"} />}
              {isTutor && (
                <Button size="sm" colorScheme="brand" leftIcon={<HiOutlinePlus />} ml={{ md: "auto" }} onClick={() => navigate(newLessonForCourseUrl(course._id))}>
                  New lesson
                </Button>
              )}
            </Flex>
          </Flex>
        </Flex>
      </Box>

      {isTutor && course.joinCode && (
        <Box mb="6">
          <ShareLinkCard joinCode={course.joinCode} title={course.title} joinOpen={course.joinOpen} />
        </Box>
      )}

      {/* Tabs */}
      {tabs.length > 1 && (
        <Flex role="tablist" gap="6" borderBottom="1px solid" borderColor="ink.100" mb="5" overflowX="auto">
          {tabs.map((t) => {
            const on = tab === t.id;
            return (
              <Box
                key={t.id}
                as="button"
                type="button"
                role="tab"
                aria-selected={on}
                onClick={() => setTab(t.id)}
                pb="3"
                fontSize="sm"
                fontWeight={on ? 700 : 500}
                color={on ? "brand.600" : "ink.500"}
                borderBottom="2px solid"
                borderColor={on ? "brand.500" : "transparent"}
                mb="-1px"
                whiteSpace="nowrap"
                _hover={{ color: on ? "brand.600" : "ink.800" }}
              >
                {t.label}
                {!!t.badge && (
                  <Box
                    as="span"
                    ml="1.5"
                    px="1.5"
                    minW="18px"
                    display="inline-block"
                    textAlign="center"
                    borderRadius="full"
                    bg="brand.500"
                    color="white"
                    fontSize="10px"
                    fontWeight={700}
                    lineHeight="18px"
                  >
                    {t.badge}
                  </Box>
                )}
              </Box>
            );
          })}
        </Flex>
      )}

      {tab === "announcements" ? (
        <AnnouncementsPanel course={course} />
      ) : tab === "qa" ? (
        <QAPanel course={course} />
      ) : tab === "students" && isTutor ? (
        <StudentsPanel course={course} />
      ) : tab === "attendance" && isTutor ? (
        <AttendancePanel course={course} />
      ) : tab === "assessments" && isTutor ? (
        <AssessmentsPanel course={course} />
      ) : tab === "settings" && isTutor ? (
        <SettingsPanel course={course} />
      ) : (
        <LessonsPanel course={course} />
      )}

      <AlertDialog isOpen={confirmLeave} leastDestructiveRef={cancelRef} onClose={() => setConfirmLeave(false)} isCentered>
        <AlertDialogOverlay>
          <AlertDialogContent borderRadius="2xl">
            <AlertDialogHeader>Leave {course.title}?</AlertDialogHeader>
            <AlertDialogBody color="ink.600">You'll stop seeing its lessons. You can rejoin with the course link.</AlertDialogBody>
            <AlertDialogFooter gap="3">
              <Button ref={cancelRef} variant="ghost" onClick={() => setConfirmLeave(false)}>
                Cancel
              </Button>
              <Button colorScheme="red" isLoading={leaving} onClick={doLeave}>
                Leave course
              </Button>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialogOverlay>
      </AlertDialog>
    </>,
  );
};

export default CourseDetailPage;
