import { useEffect, useRef, useState } from "react";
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
  Checkbox,
  Circle,
  Flex,
  HStack,
  Icon,
  IconButton,
  Input,
  Menu,
  MenuButton,
  MenuItem,
  MenuList,
  Skeleton,
  Stack,
  Text,
  Textarea,
  Tooltip,
} from "@chakra-ui/react";
import {
  HiEllipsisVertical,
  HiOutlineEye,
  HiOutlineMegaphone,
  HiOutlinePencilSquare,
  HiOutlineTrash,
  HiMiniMapPin,
} from "react-icons/hi2";
import toast from "react-hot-toast";
import {
  Announcement,
  CourseDetail,
  announcementsKey,
  apiError,
  courseKey,
  deleteAnnouncement,
  getAnnouncements,
  postAnnouncement,
  updateAnnouncement,
} from "src/api-endpoints/courses";
import LinkifiedText from "src/components/RichText/LinkifiedText";

const when = (iso: string) => {
  const d = new Date(iso);
  const s = (Date.now() - d.getTime()) / 1000;
  if (s < 60) return "Just now";
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  return d.toLocaleString(undefined, { day: "numeric", month: "short", year: d.getFullYear() === new Date().getFullYear() ? undefined : "numeric", hour: "numeric", minute: "2-digit" });
};

const Composer = ({
  initial,
  submitLabel,
  onSubmit,
  onCancel,
  showPin,
}: {
  initial?: { title: string; body: string; pinned: boolean };
  submitLabel: string;
  onSubmit: (v: { title: string; body: string; pinned: boolean }) => Promise<boolean>;
  onCancel?: () => void;
  showPin?: boolean;
}) => {
  const [title, setTitle] = useState(initial?.title ?? "");
  const [body, setBody] = useState(initial?.body ?? "");
  const [pinned, setPinned] = useState(initial?.pinned ?? false);
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState(!!initial);

  const submit = async () => {
    setBusy(true);
    const ok = await onSubmit({ title: title.trim(), body: body.trim(), pinned });
    setBusy(false);
    if (ok && !initial) {
      setTitle("");
      setBody("");
      setPinned(false);
      setOpen(false);
    }
  };

  if (!open)
    return (
      <Box
        as="button"
        type="button"
        onClick={() => setOpen(true)}
        w="full"
        textAlign="left"
        bg="white"
        border="1px solid"
        borderColor="ink.100"
        borderRadius="2xl"
        boxShadow="card"
        px="5"
        py="4"
        color="ink.500"
        fontSize="sm"
        _hover={{ borderColor: "brand.300" }}
      >
        <HStack spacing="3">
          <Circle size="36px" bg="brand.50" color="brand.600">
            <Icon as={HiOutlineMegaphone} boxSize={5} />
          </Circle>
          <Text>Post an announcement to your students…</Text>
        </HStack>
      </Box>
    );

  return (
    <Box bg="white" border="1px solid" borderColor="brand.200" borderRadius="2xl" boxShadow="card" p={{ base: 4, md: 5 }}>
      <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Title (optional)" fontWeight={700} variant="flushed" mb="3" maxLength={150} />
      <Textarea
        value={body}
        onChange={(e) => setBody(e.target.value)}
        placeholder="Write your announcement. Links you paste will be clickable."
        rows={5}
        autoFocus={!initial}
        maxLength={5000}
      />
      <Flex justify="space-between" align={{ base: "flex-start", sm: "center" }} mt="3" gap="3" direction={{ base: "column", sm: "row" }}>
        {showPin ? (
          <Checkbox isChecked={pinned} onChange={(e) => setPinned(e.target.checked)} colorScheme="purple">
            <Text fontSize="sm">Pin to the top</Text>
          </Checkbox>
        ) : (
          <span />
        )}
        <HStack>
          <Button
            variant="ghost"
            onClick={() => {
              if (onCancel) onCancel();
              else setOpen(false);
            }}
          >
            Cancel
          </Button>
          <Button colorScheme="brand" onClick={submit} isLoading={busy} isDisabled={!body.trim()}>
            {submitLabel}
          </Button>
        </HStack>
      </Flex>
      {!initial && (
        <Text fontSize="xs" color="ink.500" mt="2">
          Students are notified in the app and by push, and by email unless they've turned course emails off.
        </Text>
      )}
    </Box>
  );
};

const AnnouncementCard = ({
  a,
  course,
  isTutor,
  onChanged,
}: {
  a: Announcement;
  course: CourseDetail;
  isTutor: boolean;
  onChanged: () => void;
}) => {
  const [editing, setEditing] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const isNew = !isTutor && a.read === false;

  const save = async (patch: Partial<{ title: string; body: string; pinned: boolean }>) => {
    try {
      await updateAnnouncement(course._id, a._id, patch);
      onChanged();
      return true;
    } catch (e) {
      toast.error(apiError(e));
      return false;
    }
  };

  if (editing)
    return (
      <Composer
        initial={{ title: a.title, body: a.body, pinned: a.pinned }}
        submitLabel="Save"
        onSubmit={async (v) => {
          const ok = await save({ title: v.title, body: v.body });
          if (ok) setEditing(false);
          return ok;
        }}
        onCancel={() => setEditing(false)}
      />
    );

  return (
    <Box
      bg="white"
      border="1px solid"
      borderColor={a.pinned ? "brand.200" : isNew ? "brand.100" : "ink.100"}
      borderRadius="2xl"
      boxShadow="card"
      p={{ base: 4, md: 5 }}
      position="relative"
    >
      <Flex justify="space-between" align="flex-start" gap="3">
        <HStack spacing="3" minW="0">
          <Avatar size="sm" name={a.author?.name} src={a.author?.photoURL} bg="brand.500" color="white" />
          <Box minW="0">
            <HStack spacing="2">
              <Text fontSize="sm" fontWeight={700} noOfLines={1}>
                {a.author?.name ?? "Tutor"}
              </Text>
              {a.pinned && (
                <Badge colorScheme="purple" textTransform="none" borderRadius="md" display="flex" alignItems="center" gap="1">
                  <Icon as={HiMiniMapPin} boxSize={3} /> Pinned
                </Badge>
              )}
              {isNew && (
                <Badge colorScheme="green" textTransform="none" borderRadius="md">
                  New
                </Badge>
              )}
            </HStack>
            <Text fontSize="xs" color="ink.500">
              {when(a.createdAt)}
              {a.editedAt ? " · edited" : ""}
            </Text>
          </Box>
        </HStack>
        {isTutor && (
          <Menu placement="bottom-end">
            <MenuButton as={IconButton} aria-label="Announcement options" icon={<HiEllipsisVertical />} variant="ghost" size="sm" />
            <MenuList fontSize="sm">
              <MenuItem icon={<HiMiniMapPin />} onClick={() => save({ pinned: !a.pinned })}>
                {a.pinned ? "Unpin" : "Pin to the top"}
              </MenuItem>
              <MenuItem icon={<HiOutlinePencilSquare />} onClick={() => setEditing(true)}>
                Edit
              </MenuItem>
              <MenuItem icon={<HiOutlineTrash />} color="red.600" onClick={() => setConfirm(true)}>
                Delete
              </MenuItem>
            </MenuList>
          </Menu>
        )}
      </Flex>

      {a.title && (
        <Text fontWeight={800} fontSize="lg" color="ink.900" mt="3">
          {a.title}
        </Text>
      )}
      <LinkifiedText fontSize="sm" color="ink.800" mt={a.title ? "1" : "3"} lineHeight="1.7">
        {a.body}
      </LinkifiedText>

      {isTutor && typeof a.readCount === "number" && (
        <Tooltip label="Students who've opened the Announcements tab since this was posted">
          <HStack spacing="1.5" mt="4" color="ink.500" fontSize="xs" w="fit-content">
            <Icon as={HiOutlineEye} />
            <Text>
              Seen by {a.readCount} of {a.studentCount ?? 0} {a.studentCount === 1 ? "student" : "students"}
            </Text>
          </HStack>
        </Tooltip>
      )}

      <AlertDialog isOpen={confirm} leastDestructiveRef={cancelRef} onClose={() => setConfirm(false)} isCentered>
        <AlertDialogOverlay>
          <AlertDialogContent borderRadius="2xl" mx="4">
            <AlertDialogHeader>Delete this announcement?</AlertDialogHeader>
            <AlertDialogBody color="ink.600">Students won't see it any more. This can't be undone.</AlertDialogBody>
            <AlertDialogFooter gap="3">
              <Button ref={cancelRef} variant="ghost" onClick={() => setConfirm(false)}>
                Cancel
              </Button>
              <Button
                colorScheme="red"
                onClick={async () => {
                  setConfirm(false);
                  try {
                    await deleteAnnouncement(course._id, a._id);
                    toast.success("Announcement deleted");
                    onChanged();
                  } catch (e) {
                    toast.error(apiError(e));
                  }
                }}
              >
                Delete
              </Button>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialogOverlay>
      </AlertDialog>
    </Box>
  );
};

const AnnouncementsPanel = ({ course }: { course: CourseDetail }) => {
  const queryClient = useQueryClient();
  const isTutor = course.role === "tutor";
  const list = useQuery({ queryKey: announcementsKey(course._id), queryFn: () => getAnnouncements(course._id) });

  // Opening the tab marks everything read; refresh the course so its badge clears.
  useEffect(() => {
    if (!isTutor && list.isSuccess && course.unreadAnnouncements)
      queryClient.invalidateQueries(courseKey(course._id));
  }, [isTutor, list.isSuccess, course.unreadAnnouncements, course._id, queryClient]);

  const refresh = () => {
    queryClient.invalidateQueries(announcementsKey(course._id));
    queryClient.invalidateQueries(courseKey(course._id));
  };

  return (
    <Stack spacing="4" maxW="820px">
      {isTutor && (
        <Composer
          submitLabel="Post"
          showPin
          onSubmit={async (v) => {
            try {
              const r = await postAnnouncement(course._id, v);
              toast.success(r?.message || "Posted");
              refresh();
              return true;
            } catch (e) {
              toast.error(apiError(e));
              return false;
            }
          }}
        />
      )}

      {list.isLoading ? (
        <Skeleton h="160px" borderRadius="2xl" />
      ) : !list.data?.items.length ? (
        <Flex direction="column" align="center" textAlign="center" gap="2" py="12" px="6" bg="white" border="1px dashed" borderColor="ink.200" borderRadius="2xl">
          <Circle size="56px" bg="brand.50" color="brand.600">
            <Icon as={HiOutlineMegaphone} boxSize={6} />
          </Circle>
          <Text fontWeight={700} mt="2">
            No announcements yet
          </Text>
          <Text fontSize="sm" color="ink.500" maxW="380px">
            {isTutor
              ? "Share reminders, extra reading, deadlines or anything else your class should know."
              : "When your tutor posts something for the class, it will appear here and you'll be notified."}
          </Text>
        </Flex>
      ) : (
        list.data.items.map((a) => <AnnouncementCard key={a._id} a={a} course={course} isTutor={isTutor} onChanged={refresh} />)
      )}
    </Stack>
  );
};

export default AnnouncementsPanel;
