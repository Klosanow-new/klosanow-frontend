import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Box,
  Button,
  Checkbox,
  Circle,
  Flex,
  Heading,
  HStack,
  Icon,
  Skeleton,
  Stack,
  Text,
  Textarea,
} from "@chakra-ui/react";
import { HiOutlineChatBubbleLeftRight } from "react-icons/hi2";
import toast from "react-hot-toast";
import { QaQuestion, askQuestion, formatVideoTime, getLessonQuestions, lessonQaKey } from "src/api-endpoints/qa";
import { apiError } from "src/api-endpoints/courses";
import QuestionThread from "./QuestionThread";

/** Questions and answers under a course lesson's video. */
const LessonQA = ({
  lessonId,
  getCurrentTime,
  onSeek,
  highlightId,
}: {
  lessonId: string;
  /** The video's current position in seconds, if it's playing or paused part-way. */
  getCurrentTime: () => number | null;
  onSeek: (seconds: number) => void;
  highlightId?: string | null;
}) => {
  const queryClient = useQueryClient();
  const [sort, setSort] = useState<"top" | "new">("top");
  const data = useQuery({ queryKey: [...lessonQaKey(lessonId), sort], queryFn: () => getLessonQuestions(lessonId, sort) });
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [atTime, setAtTime] = useState(true);
  const [now, setNow] = useState<number | null>(null);
  const isTutor = !!data.data?.isTutor;

  // Keep the "at 4:32" label close to the video while the box is open.
  useEffect(() => {
    if (!text) return;
    setNow(getCurrentTime());
    const t = setInterval(() => setNow(getCurrentTime()), 1000);
    return () => clearInterval(t);
  }, [text, getCurrentTime]);

  // Opened from a notification: scroll to that question once it's on the page.
  useEffect(() => {
    if (!highlightId || !data.data) return;
    const el = document.getElementById(`q-${highlightId}`);
    if (el) setTimeout(() => el.scrollIntoView({ behavior: "smooth", block: "center" }), 300);
  }, [highlightId, data.data]);

  const replace = (id: string, next: QaQuestion | null) => {
    queryClient.setQueryData([...lessonQaKey(lessonId), sort], (old: any) =>
      old
        ? {
            ...old,
            items: next ? old.items.map((q: QaQuestion) => (q._id === id ? next : q)) : old.items.filter((q: QaQuestion) => q._id !== id),
          }
        : old,
    );
    queryClient.invalidateQueries(["qa", "course"]);
  };

  const ask = async () => {
    setBusy(true);
    try {
      const q = await askQuestion(lessonId, text.trim(), atTime ? getCurrentTime() : null);
      queryClient.setQueryData([...lessonQaKey(lessonId), sort], (old: any) => (old ? { ...old, items: [q, ...old.items] } : old));
      queryClient.invalidateQueries(lessonQaKey(lessonId));
      queryClient.invalidateQueries(["qa", "course"]);
      setText("");
      toast.success(isTutor ? "Posted" : "Question posted. Your tutor has been notified.");
    } catch (e) {
      toast.error(apiError(e));
    } finally {
      setBusy(false);
    }
  };

  const items = data.data?.items ?? [];
  const highlighted = highlightId ? items.find((q) => q._id === highlightId) : undefined;
  const ordered = highlighted ? [highlighted, ...items.filter((q) => q !== highlighted)] : items;

  return (
    <Box mt="8">
      <Flex justify="space-between" align="center" mb="4" gap="3" wrap="wrap">
        <HStack spacing="2">
          <Icon as={HiOutlineChatBubbleLeftRight} boxSize={6} color="brand.500" />
          <Heading fontSize="xl">Questions & answers</Heading>
          {items.length > 0 && (
            <Text color="ink.500" fontSize="sm">
              · {items.length}
            </Text>
          )}
        </HStack>
        {items.length > 1 && (
          <HStack bg="ink.100" p="1" borderRadius="full" spacing="1">
            {(["top", "new"] as const).map((s) => (
              <Button
                key={s}
                size="xs"
                borderRadius="full"
                variant="ghost"
                bg={sort === s ? "white" : "transparent"}
                boxShadow={sort === s ? "sm" : "none"}
                onClick={() => setSort(s)}
              >
                {s === "top" ? "Top" : "Newest"}
              </Button>
            ))}
          </HStack>
        )}
      </Flex>

      <Box bg="white" border="1px solid" borderColor="ink.100" borderRadius="2xl" boxShadow="card" p={{ base: 4, md: 5 }} mb="5">
        <Textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={isTutor ? "Start a discussion or add a note for your students…" : "Ask your tutor about something in this lesson…"}
          rows={text ? 4 : 2}
          maxLength={4000}
          fontSize="sm"
        />
        {text && (
          <Flex justify="space-between" align={{ base: "flex-start", sm: "center" }} mt="3" gap="3" direction={{ base: "column", sm: "row" }}>
            {now !== null && now > 0 ? (
              <Checkbox isChecked={atTime} onChange={(e) => setAtTime(e.target.checked)} colorScheme="purple">
                <Text fontSize="sm">Link it to {formatVideoTime(now)} in the video</Text>
              </Checkbox>
            ) : (
              <Text fontSize="xs" color="ink.500">
                Everyone in the course can see questions, so classmates can help too.
              </Text>
            )}
            <HStack>
              <Button size="sm" variant="ghost" onClick={() => setText("")}>
                Cancel
              </Button>
              <Button size="sm" colorScheme="brand" onClick={ask} isLoading={busy} isDisabled={!text.trim()}>
                {isTutor ? "Post" : "Ask question"}
              </Button>
            </HStack>
          </Flex>
        )}
      </Box>

      {data.isLoading ? (
        <Skeleton h="140px" borderRadius="2xl" />
      ) : data.isError ? (
        <Text fontSize="sm" color="ink.500">
          {apiError(data.error, "Couldn't load questions.")}
        </Text>
      ) : !items.length ? (
        <Flex direction="column" align="center" textAlign="center" gap="2" py="8" px="6" border="1px dashed" borderColor="ink.200" borderRadius="2xl">
          <Circle size="48px" bg="brand.50" color="brand.600">
            <Icon as={HiOutlineChatBubbleLeftRight} boxSize={5} />
          </Circle>
          <Text fontWeight={700} fontSize="sm">
            No questions yet
          </Text>
          <Text fontSize="sm" color="ink.500" maxW="360px">
            {isTutor
              ? "When students ask about this lesson, their questions appear here and you'll be notified."
              : "Stuck on something? Ask it here. The moment in the video is saved with your question."}
          </Text>
        </Flex>
      ) : (
        <Stack spacing="4">
          {ordered.map((q) => (
            <QuestionThread key={q._id} q={q} onSeek={onSeek} highlight={q._id === highlightId} onChange={(next) => replace(q._id, next)} />
          ))}
        </Stack>
      )}
    </Box>
  );
};

export default LessonQA;
