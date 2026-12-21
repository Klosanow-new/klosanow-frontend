import { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import {
  AlertDialog,
  AlertDialogBody,
  AlertDialogContent,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogOverlay,
  Badge,
  Box,
  Button,
  Circle,
  Flex,
  Icon,
  List,
  ListIcon,
  ListItem,
  Text,
} from "@chakra-ui/react";
import { HiCheckCircle, HiOutlineAcademicCap, HiOutlineBookOpen } from "react-icons/hi2";
import toast from "react-hot-toast";
import { switchAccountType } from "src/api-endpoints/user/user.api";
import { updateUserData } from "src/redux/reducers/userReducer";
import { useStoreDispatch, useStoreSelector } from "src/redux/hooks";
import { useAccountType } from "src/utils/accountType";

const TUTOR_GAINS = [
  "Create courses and share a join link with your class",
  "Record or upload video lessons, with AI slides",
  "Track attendance and set AI-written quizzes",
  "Post announcements and answer students' questions",
];

/** Shows whether this is a student or tutor account, and switches between them. */
const AccountTypeCard = () => {
  const type = useAccountType();
  const user = useStoreSelector((s) => s.user);
  const dispatch = useStoreDispatch();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [confirm, setConfirm] = useState(false);
  const [saving, setSaving] = useState(false);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const next = type === "student" ? "tutor" : "student";

  const doSwitch = async () => {
    setSaving(true);
    try {
      const res = await switchAccountType(next);
      dispatch(updateUserData({ ...user, data: { ...(user.data as any), ...(res?.data ?? {}), accountType: next } }));
      queryClient.invalidateQueries(["courses"]);
      setConfirm(false);
      if (next === "tutor") {
        toast.success("You're a tutor now. Start by creating your first course.");
        navigate("/courses/new");
      } else {
        toast.success("Switched to a student account");
        navigate("/dashboard");
      }
    } catch (e: any) {
      toast.error(e?.response?.data?.message || "Couldn't switch your account. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Box bg="white" border="1px solid" borderColor="ink.100" borderRadius="2xl" boxShadow="card" p={{ base: 5, md: 6 }} mb="6" maxW="820px">
      <Flex gap="4" align={{ base: "flex-start", sm: "center" }} direction={{ base: "column", sm: "row" }}>
        <Circle size="52px" bg="brand.50" color="brand.600" flexShrink={0}>
          <Icon as={type === "tutor" ? HiOutlineAcademicCap : HiOutlineBookOpen} boxSize={6} />
        </Circle>
        <Box flex="1">
          <Flex align="center" gap="2">
            <Text fontWeight={800} color="ink.900">
              Account type
            </Text>
            <Badge colorScheme="purple" textTransform="none" borderRadius="md">
              {type === "tutor" ? "Tutor" : "Student"}
            </Badge>
          </Flex>
          <Text fontSize="sm" color="ink.600" mt="1">
            {type === "tutor"
              ? "You can create courses and lessons, and you can still join other tutors' courses as a learner."
              : "You can join courses, watch lessons, take quizzes and ask your tutor questions."}
          </Text>
        </Box>
        <Button
          colorScheme={type === "student" ? "brand" : "gray"}
          variant={type === "student" ? "solid" : "outline"}
          onClick={() => setConfirm(true)}
          flexShrink={0}
        >
          {type === "student" ? "Become a tutor" : "Switch to student"}
        </Button>
      </Flex>

      <AlertDialog isOpen={confirm} leastDestructiveRef={cancelRef} onClose={() => setConfirm(false)} isCentered>
        <AlertDialogOverlay>
          <AlertDialogContent borderRadius="2xl" mx="4">
            <AlertDialogHeader>{next === "tutor" ? "Become a tutor?" : "Switch to a student account?"}</AlertDialogHeader>
            <AlertDialogBody color="ink.700" fontSize="sm">
              {next === "tutor" ? (
                <>
                  <Text mb="3">You'll keep all your courses as a student, and you'll also be able to:</Text>
                  <List spacing="2">
                    {TUTOR_GAINS.map((g) => (
                      <ListItem key={g} display="flex" alignItems="flex-start">
                        <ListIcon as={HiCheckCircle} color="green.500" mt="0.5" />
                        {g}
                      </ListItem>
                    ))}
                  </List>
                </>
              ) : (
                <Text>
                  The tools for making lessons and courses will be hidden. Nothing is deleted: your courses keep running
                  for your students, and you can switch back here at any time.
                </Text>
              )}
            </AlertDialogBody>
            <AlertDialogFooter gap="3">
              <Button ref={cancelRef} variant="ghost" onClick={() => setConfirm(false)}>
                Cancel
              </Button>
              <Button colorScheme="brand" onClick={doSwitch} isLoading={saving}>
                {next === "tutor" ? "Become a tutor" : "Switch"}
              </Button>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialogOverlay>
      </AlertDialog>
    </Box>
  );
};

export default AccountTypeCard;
