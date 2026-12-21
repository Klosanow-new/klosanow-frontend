import React from "react";
import {
  Box,
  Button,
  Flex,
  HStack,
  Icon,
  Progress,
  Spinner,
  Text,
} from "@chakra-ui/react";
import { Link as RouterLink, useParams, useNavigate, useSearchParams } from "react-router-dom";
import LessonQA from "src/components/QA/LessonQA";
import type { VideoController } from "src/components/VideoPlayer/VideoPlayer";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { HiArrowLeft, HiOutlineCheckBadge, HiOutlineClipboardDocumentCheck } from "react-icons/hi2";
import { courseKey, getCourse } from "src/api-endpoints/courses";
import { coursePageUrl, lessonQuizBuilderUrl, takeQuizUrl } from "src/data/pageUrl";
import useWatchTracker from "src/hooks/useWatchTracker";
import { capitalize } from "lodash";

import { Lesson } from "src/types";
import { getLesson } from "src/api-endpoints/lessons";
import { useStoreSelector } from "src/redux/hooks";
import { dashboardPagePath } from "src/data/pageUrl";
import { VideoPlayer } from "src/components";
import thumbnailPlaceholder from "src/assets/images/thumb.jpg";

const WatchLesson: React.FC = () => {
  const { lessonId } = useParams();
  const [searchParams] = useSearchParams();
  const player = React.useRef<VideoController | null>(null);
  const getVideoTime = React.useCallback(() => player.current?.currentTime() ?? null, []);
  const seekVideo = React.useCallback((t: number) => player.current?.seek(t), []);
  const navigate = useNavigate();
  const lessons = useStoreSelector((state) => state.lessons["lessons"]);

  // The owner following their own link already has the lesson in the store, so
  // it renders without a round trip. Anyone else has to fetch it.
  const cachedLesson = (lessons.data || []).find(
    (item: Lesson) => item._id === lessonId,
  );

  const [lesson, setLesson] = React.useState<Lesson | null>(
    cachedLesson || null,
  );
  const [loading, setLoading] = React.useState(!cachedLesson);
  const [error, setError] = React.useState("");

  const loadLesson = React.useCallback(async () => {
    if (!lessonId) return;

    setLoading(true);
    setError("");

    try {
      const res = await getLesson(lessonId);
      const data: Lesson | undefined = res?.data;

      if (!data?.videoUrl) throw new Error("This lesson has no recording");
      setLesson(data);
    } catch (err: any) {
      setError(
        err?.response?.status === 404
          ? "This lesson no longer exists, or the link is incomplete. Ask whoever shared it to send the link again."
          : (err?.response?.data?.message ??
              err?.message ??
              "We could not load this lesson"),
      );
    } finally {
      setLoading(false);
    }
  }, [lessonId]);

  React.useEffect(() => {
    if (cachedLesson) {
      setLesson(cachedLesson);
      setLoading(false);
      return;
    }
    loadLesson();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lessonId, loadLesson]);

  const videoUrl = lesson?.videoUrl || "";

  // Course lessons: load the course for the student's saved progress. Tutors
  // and anyone not enrolled get no progress (or a 403) and are not tracked.
  const courseId = lesson?.course ? String(lesson.course) : "";
  const queryClient = useQueryClient();
  const course = useQuery({
    queryKey: courseKey(courseId),
    queryFn: () => getCourse(courseId),
    enabled: !!courseId,
    retry: false,
  });
  const isStudent = course.data?.role === "student";
  const progress = isStudent && lessonId ? course.data?.progress?.[lessonId] : undefined;
  // Resume point is read once; later saves must not move the playhead.
  const initialPosition = React.useRef<number | undefined>(undefined);
  if (initialPosition.current === undefined && progress && !progress.attended)
    initialPosition.current = progress.lastPosition;
  const tracker = useWatchTracker(lessonId, isStudent, (saved) => {
    if (!lessonId) return;
    queryClient.setQueryData(courseKey(courseId), (old: any) =>
      old
        ? {
            ...old,
            progress: {
              ...(old.progress || {}),
              [lessonId]: { ...(old.progress?.[lessonId] || {}), ...saved },
            },
          }
        : old,
    );
  });

  // Leaving the page: refresh the course so its lesson list shows new progress.
  React.useEffect(
    () => () => {
      if (courseId) {
        setTimeout(() => queryClient.invalidateQueries(courseKey(courseId)), 1500);
      }
    },
    [courseId, queryClient],
  );

  // Wait for course progress so the player can resume where the student stopped.
  if (loading || (!!courseId && course.fetchStatus === "fetching" && !course.data)) {
    return (
      <Flex align="center" justify="center" minH="60vh" direction="column" gap="12px">
        <Spinner color="primary.50" size="lg" />
        <Text color="black.30">Loading lesson…</Text>
      </Flex>
    );
  }

  if (error || !lesson) {
    return (
      <Flex
        align="center"
        justify="center"
        minH="60vh"
        direction="column"
        gap="16px"
        p="24px"
        textAlign="center"
      >
        <Text fontSize="18px" fontWeight="500">
          This lesson could not be opened
        </Text>
        <Text color="black.30" maxW="480px">
          {error || "This lesson could not be found"}
        </Text>
        <Flex gap="12px">
          <Button onClick={loadLesson} bg="primary.50" color="#fff" _hover={{ opacity: 0.8 }}>
            Try again
          </Button>
          <Button variant="outline" onClick={() => navigate(dashboardPagePath)}>
            Go to dashboard
          </Button>
        </Flex>
      </Flex>
    );
  }

  return (
    <Box w="full" maxW="1000px" mx="auto" px={{ base: "4", md: "6", xl: "8" }} py={{ base: "5", md: "8" }}>
      {course.data && (
        <Button
          as={RouterLink}
          to={coursePageUrl(course.data._id)}
          variant="ghost"
          size="sm"
          leftIcon={<HiArrowLeft />}
          mb="3"
          ml="-2"
          color="ink.600"
        >
          {course.data.code ? `${course.data.code} · ` : ""}
          {course.data.title}
        </Button>
      )}
      <Text fontSize={["20px", "24px"]} fontWeight="500" mb="4px">
        {capitalize(lesson.title)}
      </Text>
      <Text color="black.30" fontSize="14px" mb="16px">
        {lesson.tutor_name || lesson.user?.name}
      </Text>

      <VideoPlayer
        src={videoUrl}
        poster={lesson.thumbnailUrl || thumbnailPlaceholder}
        onTimeTick={tracker.onTick}
        onPlaybackStop={tracker.onStop}
        startAt={initialPosition.current}
        controllerRef={player}
      />

      {isStudent && (
        <Box mt="4" p="4" borderRadius="xl" bg={progress?.attended ? "green.50" : "ink.50"}>
          {progress?.attended ? (
            <HStack spacing="2" color="green.800">
              <Icon as={HiOutlineCheckBadge} boxSize={5} />
              <Text fontSize="sm" fontWeight={600}>
                Attended. You watched {progress.percent}% of this lesson.
              </Text>
            </HStack>
          ) : (
            <>
              <Flex justify="space-between" fontSize="sm" mb="2" gap="3">
                <Text color="ink.700" fontWeight={600}>
                  Watch at least 80% for this lesson to count as attended
                </Text>
                <Text color="ink.500" flexShrink={0}>
                  {progress?.percent ?? 0}% so far
                </Text>
              </Flex>
              <Progress value={progress?.percent ?? 0} size="sm" borderRadius="full" colorScheme="purple" />
              <Text fontSize="xs" color="ink.500" mt="2">
                Your tutor can see how much of each lesson you watch. Skipping ahead doesn't count.
              </Text>
            </>
          )}
        </Box>
      )}

      {course.data && lessonId && (() => {
        const quiz = course.data.quizzes?.[lessonId];
        const isTutor = course.data.role === "tutor";
        if (!quiz && !isTutor) return null;
        const locked = !isTutor && !progress?.attended;
        return (
          <Flex
            mt="4"
            p="4"
            borderRadius="xl"
            border="1px solid"
            borderColor="ink.100"
            bg="white"
            align={{ base: "flex-start", sm: "center" }}
            justify="space-between"
            gap="3"
            direction={{ base: "column", sm: "row" }}
          >
            <HStack spacing="3">
              <Icon as={HiOutlineClipboardDocumentCheck} boxSize={7} color="brand.500" />
              <Box>
                <Text fontWeight={700} fontSize="sm">
                  {isTutor
                    ? quiz
                      ? `Lesson quiz · ${quiz.questionCount} questions · ${quiz.status === "published" ? "Published" : "Draft"}`
                      : "No quiz for this lesson yet"
                    : `Lesson quiz · ${quiz!.questionCount} questions`}
                </Text>
                <Text fontSize="xs" color="ink.500">
                  {isTutor
                    ? "Write one with AI from your slides or notes, then check it before publishing."
                    : quiz!.best
                    ? `Your best: ${quiz!.best.percent}% (${quiz!.best.score} of ${quiz!.best.total})${quiz!.best.passed ? ", passed" : ""}`
                    : locked
                    ? "Opens when you've watched 80% of the lesson."
                    : "Check what you've learnt."}
                </Text>
              </Box>
            </HStack>
            <Button
              as={RouterLink}
              to={isTutor ? lessonQuizBuilderUrl(course.data._id, lessonId) : takeQuizUrl(lessonId)}
              size="sm"
              colorScheme="brand"
              variant={isTutor || quiz?.best ? "outline" : "solid"}
              flexShrink={0}
            >
              {isTutor ? (quiz ? "Edit quiz" : "Create quiz") : quiz!.best ? "View quiz" : locked ? "View quiz" : "Take the quiz"}
            </Button>
          </Flex>
        );
      })()}

      {lesson.about && (
        <Text fontSize="14px" mt="16px" color="black.30" whiteSpace="pre-wrap">
          {lesson.about}
        </Text>
      )}

      {lesson.tutor_bio && (
        <Text fontSize="14px" mt="12px" fontWeight="500">
          {lesson.tutor_bio}
        </Text>
      )}

      {course.data && lessonId && (
        <LessonQA
          lessonId={lessonId}
          getCurrentTime={getVideoTime}
          onSeek={seekVideo}
          highlightId={searchParams.get("q")}
        />
      )}
    </Box>
  );
};

export default WatchLesson;
