import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Box, Button, Circle, Flex, HStack, Icon, Skeleton, Stack, Text } from "@chakra-ui/react";
import { HiOutlineChatBubbleLeftRight } from "react-icons/hi2";
import { CourseDetail, courseKey } from "src/api-endpoints/courses";
import { QaQuestion, courseQaKey, getCourseQuestions } from "src/api-endpoints/qa";
import QuestionThread from "src/components/QA/QuestionThread";

type Filter = "all" | "unanswered" | "mine";

/** Every question in a course, newest activity first. Tutors default to the unanswered ones. */
const QAPanel = ({ course }: { course: CourseDetail }) => {
  const isTutor = course.role === "tutor";
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState<Filter>(isTutor && course.unansweredQuestions ? "unanswered" : "all");
  const data = useQuery({ queryKey: courseQaKey(course._id, filter), queryFn: () => getCourseQuestions(course._id, filter) });

  const replace = (id: string, next: QaQuestion | null) => {
    queryClient.setQueryData(courseQaKey(course._id, filter), (old: any) =>
      old
        ? {
            ...old,
            items:
              next && !(filter === "unanswered" && next.answered)
                ? old.items.map((q: QaQuestion) => (q._id === id ? next : q))
                : old.items.filter((q: QaQuestion) => q._id !== id),
          }
        : old,
    );
    queryClient.invalidateQueries(["qa"]);
    queryClient.invalidateQueries(courseKey(course._id));
  };

  const filters: [Filter, string][] = isTutor
    ? [
        ["unanswered", `Unanswered${data.data ? ` · ${data.data.unanswered}` : ""}`],
        ["all", `All${data.data ? ` · ${data.data.total}` : ""}`],
      ]
    : [
        ["all", "All questions"],
        ["mine", "My questions"],
      ];

  return (
    <Box maxW="860px">
      <Flex justify="space-between" align="center" gap="3" mb="4" wrap="wrap">
        <HStack bg="ink.100" p="1" borderRadius="full" spacing="1">
          {filters.map(([id, label]) => (
            <Button
              key={id}
              size="sm"
              borderRadius="full"
              variant="ghost"
              bg={filter === id ? "white" : "transparent"}
              boxShadow={filter === id ? "sm" : "none"}
              color={filter === id ? "ink.900" : "ink.500"}
              onClick={() => setFilter(id)}
            >
              {label}
            </Button>
          ))}
        </HStack>
        <Text fontSize="xs" color="ink.500">
          {isTutor ? "Your answers are marked “Tutor” and shown first." : "Ask questions from under each lesson's video."}
        </Text>
      </Flex>

      {data.isLoading ? (
        <Skeleton h="200px" borderRadius="2xl" />
      ) : !data.data?.items.length ? (
        <Flex direction="column" align="center" textAlign="center" gap="2" py="12" px="6" bg="white" border="1px dashed" borderColor="ink.200" borderRadius="2xl">
          <Circle size="56px" bg="brand.50" color="brand.600">
            <Icon as={HiOutlineChatBubbleLeftRight} boxSize={6} />
          </Circle>
          <Text fontWeight={700} mt="2">
            {filter === "unanswered" ? "You're all caught up" : filter === "mine" ? "You haven't asked anything yet" : "No questions yet"}
          </Text>
          <Text fontSize="sm" color="ink.500" maxW="400px">
            {filter === "unanswered"
              ? "Every question in this course has an answer."
              : isTutor
              ? "Students ask questions under each lesson's video. You'll be notified of each one."
              : "Open a lesson and ask under the video. The moment you were watching is saved with your question."}
          </Text>
        </Flex>
      ) : (
        <Stack spacing="4">
          {data.data.items.map((q) => (
            <QuestionThread key={q._id} q={q} showLesson onChange={(next) => replace(q._id, next)} />
          ))}
        </Stack>
      )}
    </Box>
  );
};

export default QAPanel;
