import { useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import {
  AlertDialog,
  AlertDialogBody,
  AlertDialogContent,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogOverlay,
  Box,
  Button,
  Flex,
  Stack,
  Switch,
  Text,
} from "@chakra-ui/react";
import toast from "react-hot-toast";
import { CourseDetail, apiError, deleteCourse, updateCourse } from "src/api-endpoints/courses";
import { coursesPagePath, editCoursePageUrl } from "src/data/pageUrl";

const Row = ({ title, text, action, danger }: { title: string; text: string; action: React.ReactNode; danger?: boolean }) => (
  <Flex
    gap="4"
    align={{ base: "flex-start", sm: "center" }}
    justify="space-between"
    direction={{ base: "column", sm: "row" }}
    p={{ base: 4, md: 5 }}
    bg="white"
    borderRadius="2xl"
    border="1px solid"
    borderColor={danger ? "red.100" : "ink.100"}
    boxShadow="card"
  >
    <Box>
      <Text fontWeight={700} color={danger ? "red.600" : "ink.900"}>
        {title}
      </Text>
      <Text fontSize="sm" color="ink.500" mt="0.5" maxW="520px">
        {text}
      </Text>
    </Box>
    <Box flexShrink={0}>{action}</Box>
  </Flex>
);

const SettingsPanel = ({ course }: { course: CourseDetail }) => {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [busy, setBusy] = useState<"open" | "reset" | "delete" | null>(null);
  const [confirm, setConfirm] = useState<"reset" | "delete" | null>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);

  const run = async (kind: "open" | "reset" | "delete", fn: () => Promise<unknown>, ok: string) => {
    setBusy(kind);
    try {
      await fn();
      await queryClient.invalidateQueries(["courses"]);
      toast.success(ok);
      setConfirm(null);
      if (kind === "delete") navigate(coursesPagePath, { replace: true });
    } catch (e) {
      toast.error(apiError(e));
    } finally {
      setBusy(null);
    }
  };

  return (
    <Stack spacing="4">
      <Row
        title="Course details"
        text="Title, code, description, cover image and the matric number setting."
        action={
          <Button as={Link} to={editCoursePageUrl(course._id)} variant="soft">
            Edit details
          </Button>
        }
      />
      <Row
        title="Accept new students"
        text={
          course.joinOpen
            ? "On: anyone with the join link can enrol."
            : "Off: the join link stops enrolling new students. Existing students keep access."
        }
        action={
          <Switch
            colorScheme="purple"
            size="lg"
            isChecked={course.joinOpen}
            isDisabled={busy === "open"}
            onChange={(e) =>
              run("open", () => updateCourse(course._id, { joinOpen: e.target.checked }), e.target.checked ? "Joining is open" : "Joining is closed")
            }
          />
        }
      />
      <Row
        title="Reset join link"
        text="Makes a new link and stops the old one working. Use it if the link was shared somewhere it shouldn't be. Enrolled students aren't affected."
        action={
          <Button variant="outline" onClick={() => setConfirm("reset")}>
            Reset link
          </Button>
        }
      />
      <Row
        danger
        title="Delete course"
        text="Removes the course and its student list. Your lessons aren't deleted: they move back to My lessons."
        action={
          <Button colorScheme="red" variant="outline" onClick={() => setConfirm("delete")}>
            Delete course
          </Button>
        }
      />

      <AlertDialog isOpen={!!confirm} leastDestructiveRef={cancelRef} onClose={() => setConfirm(null)} isCentered>
        <AlertDialogOverlay>
          <AlertDialogContent borderRadius="2xl">
            <AlertDialogHeader>{confirm === "delete" ? `Delete ${course.title}?` : "Reset the join link?"}</AlertDialogHeader>
            <AlertDialogBody color="ink.600">
              {confirm === "delete"
                ? `${course.studentCount} enrolled ${course.studentCount === 1 ? "student" : "students"} will lose access. This can't be undone.`
                : "The current link will stop working straight away. You'll need to share the new one."}
            </AlertDialogBody>
            <AlertDialogFooter gap="3">
              <Button ref={cancelRef} variant="ghost" onClick={() => setConfirm(null)}>
                Cancel
              </Button>
              {confirm === "delete" ? (
                <Button colorScheme="red" isLoading={busy === "delete"} onClick={() => run("delete", () => deleteCourse(course._id), "Course deleted")}>
                  Delete course
                </Button>
              ) : (
                <Button colorScheme="brand" isLoading={busy === "reset"} onClick={() => run("reset", () => updateCourse(course._id, { resetJoinCode: true }), "New join link ready")}>
                  Reset link
                </Button>
              )}
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialogOverlay>
      </AlertDialog>
    </Stack>
  );
};

export default SettingsPanel;
