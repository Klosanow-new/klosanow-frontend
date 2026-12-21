import { useRef, useState } from "react";
import { Link } from "react-router-dom";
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
  HStack,
  Icon,
  IconButton,
  Menu,
  MenuButton,
  MenuItem,
  MenuList,
  Stack,
  Text,
  Textarea,
  Tooltip,
} from "@chakra-ui/react";
import {
  HiCheckBadge,
  HiEllipsisVertical,
  HiOutlineChatBubbleLeft,
  HiOutlineCheckCircle,
  HiOutlineClock,
  HiOutlineHandRaised,
  HiHandRaised,
  HiOutlinePencilSquare,
  HiOutlineTrash,
} from "react-icons/hi2";
import toast from "react-hot-toast";
import {
  QaQuestion,
  QaReply,
  addReply,
  deleteQuestion,
  deleteReply,
  editQuestion,
  editReply,
  formatVideoTime,
  markAnswered,
  toggleUpvote,
} from "src/api-endpoints/qa";
import { apiError } from "src/api-endpoints/courses";
import { watchLessonPageUrl } from "src/data/pageUrl";
import LinkifiedText from "src/components/RichText/LinkifiedText";

const when = (iso: string) => {
  const s = (Date.now() - new Date(iso).getTime()) / 1000;
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  if (s < 7 * 86400) return `${Math.floor(s / 86400)}d ago`;
  return new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "short" });
};

const Editor = ({
  initial = "",
  placeholder,
  submitLabel,
  onSubmit,
  onCancel,
  autoFocus,
}: {
  initial?: string;
  placeholder: string;
  submitLabel: string;
  onSubmit: (text: string) => Promise<boolean>;
  onCancel?: () => void;
  autoFocus?: boolean;
}) => {
  const [text, setText] = useState(initial);
  const [busy, setBusy] = useState(false);
  return (
    <Box>
      <Textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder={placeholder}
        rows={3}
        fontSize="sm"
        autoFocus={autoFocus}
        maxLength={4000}
        bg="white"
        onKeyDown={async (e) => {
          if (e.key === "Enter" && (e.ctrlKey || e.metaKey) && text.trim()) {
            e.preventDefault();
            setBusy(true);
            if (await onSubmit(text.trim())) setText("");
            setBusy(false);
          }
        }}
      />
      <HStack justify="flex-end" mt="2">
        {onCancel && (
          <Button size="sm" variant="ghost" onClick={onCancel}>
            Cancel
          </Button>
        )}
        <Button
          size="sm"
          colorScheme="brand"
          isDisabled={!text.trim()}
          isLoading={busy}
          onClick={async () => {
            setBusy(true);
            if (await onSubmit(text.trim())) setText("");
            setBusy(false);
          }}
        >
          {submitLabel}
        </Button>
      </HStack>
    </Box>
  );
};

const Confirm = ({
  isOpen,
  title,
  text,
  onClose,
  onConfirm,
}: {
  isOpen: boolean;
  title: string;
  text: string;
  onClose: () => void;
  onConfirm: () => void;
}) => {
  const cancelRef = useRef<HTMLButtonElement>(null);
  return (
    <AlertDialog isOpen={isOpen} leastDestructiveRef={cancelRef} onClose={onClose} isCentered>
      <AlertDialogOverlay>
        <AlertDialogContent borderRadius="2xl" mx="4">
          <AlertDialogHeader>{title}</AlertDialogHeader>
          <AlertDialogBody color="ink.600">{text}</AlertDialogBody>
          <AlertDialogFooter gap="3">
            <Button ref={cancelRef} variant="ghost" onClick={onClose}>
              Cancel
            </Button>
            <Button colorScheme="red" onClick={onConfirm}>
              Delete
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialogOverlay>
    </AlertDialog>
  );
};

const Reply = ({
  r,
  question,
  onChange,
}: {
  r: QaReply;
  question: QaQuestion;
  onChange: (q: QaQuestion | null) => void;
}) => {
  const [editing, setEditing] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const canDelete = r.mine || question.canModerate;
  return (
    <Flex gap="3" align="flex-start">
      <Avatar size="xs" name={r.author.name} src={r.author.photoURL} bg={r.isTutor ? "brand.500" : "ink.300"} color="white" mt="1" />
      <Box flex="1" minW="0" bg={r.isTutor ? "brand.50" : "ink.50"} border="1px solid" borderColor={r.isTutor ? "brand.100" : "transparent"} borderRadius="xl" px="3" py="2">
        <Flex justify="space-between" align="center" gap="2">
          <HStack spacing="2" minW="0">
            <Text fontSize="sm" fontWeight={700} noOfLines={1}>
              {r.author.name}
            </Text>
            {r.isTutor && (
              <Badge colorScheme="purple" textTransform="none" borderRadius="md" fontSize="10px">
                Tutor
              </Badge>
            )}
            <Text fontSize="xs" color="ink.500" flexShrink={0}>
              {when(r.createdAt)}
              {r.editedAt ? " · edited" : ""}
            </Text>
          </HStack>
          {canDelete && !editing && (
            <Menu placement="bottom-end">
              <MenuButton as={IconButton} aria-label="Reply options" icon={<HiEllipsisVertical />} variant="ghost" size="xs" />
              <MenuList fontSize="sm">
                {r.mine && (
                  <MenuItem icon={<HiOutlinePencilSquare />} onClick={() => setEditing(true)}>
                    Edit
                  </MenuItem>
                )}
                <MenuItem icon={<HiOutlineTrash />} color="red.600" onClick={() => setConfirm(true)}>
                  Delete
                </MenuItem>
              </MenuList>
            </Menu>
          )}
        </Flex>
        {editing ? (
          <Box mt="2">
            <Editor
              initial={r.body}
              placeholder="Your reply"
              submitLabel="Save"
              autoFocus
              onCancel={() => setEditing(false)}
              onSubmit={async (text) => {
                try {
                  onChange(await editReply(question._id, r._id, text));
                  setEditing(false);
                  return true;
                } catch (e) {
                  toast.error(apiError(e));
                  return false;
                }
              }}
            />
          </Box>
        ) : (
          <LinkifiedText fontSize="sm" color="ink.800" mt="0.5">
            {r.body}
          </LinkifiedText>
        )}
      </Box>
      <Confirm
        isOpen={confirm}
        title="Delete this reply?"
        text="This can't be undone."
        onClose={() => setConfirm(false)}
        onConfirm={async () => {
          setConfirm(false);
          try {
            onChange(await deleteReply(question._id, r._id));
          } catch (e) {
            toast.error(apiError(e));
          }
        }}
      />
    </Flex>
  );
};

/**
 * One question with its replies. `onSeek` makes the "asked at 4:32" chip jump
 * the video there; without it (course Q&A tab) the chip links to the lesson.
 */
const QuestionThread = ({
  q,
  onChange,
  onSeek,
  showLesson,
  highlight,
}: {
  q: QaQuestion;
  /** The updated question, or null when it was deleted. */
  onChange: (q: QaQuestion | null) => void;
  onSeek?: (seconds: number) => void;
  showLesson?: boolean;
  highlight?: boolean;
}) => {
  const [replying, setReplying] = useState(false);
  const [editing, setEditing] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const shownReplies = expanded || q.replies.length <= 3 ? q.replies : q.replies.slice(0, 2);
  const lessonLink = `${watchLessonPageUrl(q.lesson)}?q=${q._id}`;

  const act = async (fn: () => Promise<QaQuestion>) => {
    try {
      onChange(await fn());
    } catch (e) {
      toast.error(apiError(e));
    }
  };

  return (
    <Box
      id={`q-${q._id}`}
      bg="white"
      border="1px solid"
      borderColor={highlight ? "brand.400" : "ink.100"}
      boxShadow={highlight ? "0 0 0 3px var(--chakra-colors-brand-100)" : "card"}
      borderRadius="2xl"
      p={{ base: 4, md: 5 }}
      transition="box-shadow 0.3s, border-color 0.3s"
    >
      {showLesson && (
        <Text as={Link} to={lessonLink} fontSize="xs" color="brand.600" fontWeight={700} noOfLines={1} display="block" mb="2" _hover={{ textDecoration: "underline" }}>
          {q.lessonTitle}
        </Text>
      )}
      <Flex gap="3" align="flex-start">
        <Avatar size="sm" name={q.author.name} src={q.author.photoURL} bg={q.author.isTutor ? "brand.500" : "ink.400"} color="white" />
        <Box flex="1" minW="0">
          <Flex justify="space-between" align="flex-start" gap="2">
            <Box minW="0">
              <HStack spacing="2" flexWrap="wrap">
                <Text fontSize="sm" fontWeight={700}>
                  {q.author.name}
                </Text>
                {q.author.isTutor && (
                  <Badge colorScheme="purple" textTransform="none" borderRadius="md" fontSize="10px">
                    Tutor
                  </Badge>
                )}
                {q.answered && !q.author.isTutor && (
                  <Badge colorScheme="green" textTransform="none" borderRadius="md" fontSize="10px" display="flex" alignItems="center" gap="1">
                    <Icon as={HiCheckBadge} /> Answered
                  </Badge>
                )}
              </HStack>
              <HStack spacing="2" fontSize="xs" color="ink.500" mt="0.5">
                <Text>
                  {when(q.createdAt)}
                  {q.editedAt ? " · edited" : ""}
                </Text>
                {q.videoTime !== null && (
                  <Tooltip label={onSeek ? "Jump to this moment in the video" : "Open the lesson at this moment"}>
                    <Box
                      as={onSeek ? "button" : Link}
                      {...(onSeek ? { type: "button", onClick: () => onSeek(q.videoTime!) } : { to: lessonLink })}
                      display="inline-flex"
                      alignItems="center"
                      gap="1"
                      px="1.5"
                      borderRadius="md"
                      bg="brand.50"
                      color="brand.700"
                      fontWeight={700}
                      _hover={{ bg: "brand.100" }}
                    >
                      <Icon as={HiOutlineClock} boxSize={3} />
                      {formatVideoTime(q.videoTime)}
                    </Box>
                  </Tooltip>
                )}
              </HStack>
            </Box>
            {(q.mine || q.canModerate) && !editing && (
              <Menu placement="bottom-end">
                <MenuButton as={IconButton} aria-label="Question options" icon={<HiEllipsisVertical />} variant="ghost" size="sm" />
                <MenuList fontSize="sm">
                  {q.canModerate && (
                    <MenuItem icon={<HiOutlineCheckCircle />} onClick={() => act(() => markAnswered(q._id, !q.answered))}>
                      {q.answered ? "Mark as unanswered" : "Mark as answered"}
                    </MenuItem>
                  )}
                  {q.mine && (
                    <MenuItem icon={<HiOutlinePencilSquare />} onClick={() => setEditing(true)}>
                      Edit
                    </MenuItem>
                  )}
                  <MenuItem icon={<HiOutlineTrash />} color="red.600" onClick={() => setConfirm(true)}>
                    Delete
                  </MenuItem>
                </MenuList>
              </Menu>
            )}
          </Flex>

          {editing ? (
            <Box mt="2">
              <Editor
                initial={q.body}
                placeholder="Your question"
                submitLabel="Save"
                autoFocus
                onCancel={() => setEditing(false)}
                onSubmit={async (text) => {
                  try {
                    onChange(await editQuestion(q._id, text));
                    setEditing(false);
                    return true;
                  } catch (e) {
                    toast.error(apiError(e));
                    return false;
                  }
                }}
              />
            </Box>
          ) : (
            <LinkifiedText fontSize="md" color="ink.900" mt="2">
              {q.body}
            </LinkifiedText>
          )}

          <HStack spacing="1" mt="3" ml="-2">
            {!q.mine && !q.canModerate ? (
              <Button
                size="sm"
                variant="ghost"
                color={q.upvoted ? "brand.600" : "ink.600"}
                leftIcon={<Icon as={q.upvoted ? HiHandRaised : HiOutlineHandRaised} />}
                onClick={() => act(() => toggleUpvote(q._id))}
                aria-pressed={q.upvoted}
              >
                {q.upvoted ? "You have this question too" : "I have this question too"}
                {q.upvotes ? ` · ${q.upvotes}` : ""}
              </Button>
            ) : q.upvotes ? (
              <HStack spacing="1" px="2" color="ink.500" fontSize="sm">
                <Icon as={HiOutlineHandRaised} />
                <Text>
                  {q.upvotes} {q.upvotes === 1 ? "classmate has" : "classmates have"} this question too
                </Text>
              </HStack>
            ) : null}
            <Button size="sm" variant="ghost" color="ink.600" leftIcon={<Icon as={HiOutlineChatBubbleLeft} />} onClick={() => setReplying((v) => !v)}>
              {q.canModerate && !q.answered ? "Answer" : "Reply"}
            </Button>
          </HStack>

          {(q.replies.length > 0 || replying) && (
            <Stack spacing="3" mt="3">
              {shownReplies.map((r) => (
                <Reply key={r._id} r={r} question={q} onChange={onChange} />
              ))}
              {shownReplies.length < q.replies.length && (
                <Button size="xs" variant="link" color="brand.600" alignSelf="flex-start" onClick={() => setExpanded(true)}>
                  Show all {q.replies.length} replies
                </Button>
              )}
              {replying && (
                <Editor
                  placeholder={q.canModerate ? "Write your answer…" : "Write a reply…"}
                  submitLabel={q.canModerate ? "Post answer" : "Reply"}
                  autoFocus
                  onCancel={() => setReplying(false)}
                  onSubmit={async (text) => {
                    try {
                      onChange(await addReply(q._id, text));
                      setReplying(false);
                      return true;
                    } catch (e) {
                      toast.error(apiError(e));
                      return false;
                    }
                  }}
                />
              )}
            </Stack>
          )}
        </Box>
      </Flex>

      <Confirm
        isOpen={confirm}
        title="Delete this question?"
        text="The question and all its replies are deleted. This can't be undone."
        onClose={() => setConfirm(false)}
        onConfirm={async () => {
          setConfirm(false);
          try {
            await deleteQuestion(q._id);
            onChange(null);
            toast.success("Question deleted");
          } catch (e) {
            toast.error(apiError(e));
          }
        }}
      />
    </Box>
  );
};

export default QuestionThread;
