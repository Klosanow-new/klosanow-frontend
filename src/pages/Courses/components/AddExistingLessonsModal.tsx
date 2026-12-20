import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Box,
  Button,
  Checkbox,
  Flex,
  Image,
  Modal,
  ModalBody,
  ModalCloseButton,
  ModalContent,
  ModalFooter,
  ModalHeader,
  ModalOverlay,
  Spinner,
  Text,
} from "@chakra-ui/react";
import toast from "react-hot-toast";
import { getLessons } from "src/api-endpoints/lessons";
import { Link } from "react-router-dom";
import { apiError, moveLessonToCourse } from "src/api-endpoints/courses";
import { createLessonPagePath } from "src/data/pageUrl";

interface OwnLesson {
  _id: string;
  title: string;
  thumbnailUrl?: string;
  createdAt: string;
  course?: string | null;
}

const AddExistingLessonsModal = ({ courseId, isOpen, onClose }: { courseId: string; isOpen: boolean; onClose: () => void }) => {
  const queryClient = useQueryClient();
  const [picked, setPicked] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  const lessons = useQuery({
    queryKey: ["courses", "own-lessons"],
    queryFn: async () => ((await getLessons())?.data ?? []) as OwnLesson[],
    enabled: isOpen,
  });

  const available = useMemo(
    () => (lessons.data ?? []).filter((l) => !l.course).sort((a, b) => a.createdAt.localeCompare(b.createdAt)),
    [lessons.data],
  );
  const inOtherCourses = (lessons.data ?? []).filter((l) => l.course && l.course !== courseId).length;

  const toggle = (id: string) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));

  const close = () => {
    setPicked([]);
    onClose();
  };

  const save = async () => {
    setSaving(true);
    try {
      for (const id of picked) await moveLessonToCourse(id, courseId);
      await queryClient.invalidateQueries(["courses"]);
      toast.success(`${picked.length} ${picked.length === 1 ? "lesson" : "lessons"} added`);
      close();
    } catch (e) {
      toast.error(apiError(e));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={close} size="lg" scrollBehavior="inside" isCentered>
      <ModalOverlay />
      <ModalContent borderRadius="2xl">
        <ModalHeader>
          Add existing lessons
          <Text fontSize="sm" fontWeight={400} color="ink.500" mt="1">
            Lessons not in any course yet.
            {inOtherCourses ? ` ${inOtherCourses} more ${inOtherCourses === 1 ? "is" : "are"} already in other courses.` : ""}
          </Text>
        </ModalHeader>
        <ModalCloseButton />
        <ModalBody>
          {lessons.isLoading ? (
            <Flex justify="center" py="10">
              <Spinner color="brand.500" />
            </Flex>
          ) : lessons.isError ? (
            <Text color="ink.500" textAlign="center" py="10" fontSize="sm">
              {apiError(lessons.error, "Couldn't load your lessons. Please try again.")}
            </Text>
          ) : !available.length ? (
            <Flex direction="column" align="center" textAlign="center" gap="3" py="8">
              <Text fontWeight={600} color="ink.900">
                {lessons.data?.length ? "All your lessons are already in courses" : "You haven't made any lessons yet"}
              </Text>
              <Text color="ink.500" fontSize="sm" maxW="340px">
                {lessons.data?.length
                  ? "Move a lesson from its current course, or record a new one for this course."
                  : "Record or upload a lesson for this course and it will appear here."}
              </Text>
              <Button as={Link} to={`${createLessonPagePath}?course=${courseId}`} colorScheme="brand" size="sm" onClick={close}>
                New lesson for this course
              </Button>
            </Flex>
          ) : (
            <Box>
              {available.map((l) => {
                const on = picked.includes(l._id);
                return (
                  <Flex
                    key={l._id}
                    as="label"
                    align="center"
                    gap="3"
                    p="2.5"
                    borderRadius="xl"
                    cursor="pointer"
                    bg={on ? "brand.50" : "transparent"}
                    _hover={{ bg: on ? "brand.50" : "ink.50" }}
                  >
                    <Checkbox colorScheme="purple" isChecked={on} onChange={() => toggle(l._id)} />
                    <Image src={l.thumbnailUrl} alt="" w="72px" h="44px" objectFit="cover" borderRadius="md" bg="ink.100" flexShrink={0} />
                    <Box minW="0">
                      <Text fontWeight={600} fontSize="sm" noOfLines={1}>
                        {l.title}
                      </Text>
                      <Text fontSize="xs" color="ink.500">
                        {new Date(l.createdAt).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" })}
                      </Text>
                    </Box>
                  </Flex>
                );
              })}
            </Box>
          )}
        </ModalBody>
        <ModalFooter gap="3">
          <Button variant="ghost" onClick={close}>
            Cancel
          </Button>
          <Button colorScheme="brand" isDisabled={!picked.length} isLoading={saving} onClick={save}>
            Add {picked.length || ""} {picked.length === 1 ? "lesson" : "lessons"}
          </Button>
        </ModalFooter>
      </ModalContent>
    </Modal>
  );
};

export default AddExistingLessonsModal;
