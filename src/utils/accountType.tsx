import { Box, Button, Circle, Flex, Icon, Text } from "@chakra-ui/react";
import { Link, Outlet } from "react-router-dom";
import { HiOutlineAcademicCap } from "react-icons/hi2";
import { useStoreSelector } from "src/redux/hooks";

export type AccountType = "tutor" | "student";

/** Accounts made before account types existed count as tutors. */
export const accountTypeOf = (data: { accountType?: string } | null | undefined): AccountType =>
  data?.accountType === "student" ? "student" : "tutor";

export const useAccountType = (): AccountType =>
  accountTypeOf(useStoreSelector((s) => s.user?.data) as { accountType?: string } | null);

export const useIsStudent = () => useAccountType() === "student";

/** Shown in place of tutor-only pages (making lessons, courses, storage) to students. */
export const TutorOnlyNotice = () => (
  <Flex justify="center" px="4" py={{ base: 10, md: 20 }}>
    <Box
      maxW="460px"
      w="full"
      textAlign="center"
      bg="white"
      borderRadius="2xl"
      border="1px solid"
      borderColor="ink.100"
      boxShadow="card"
      p={{ base: 6, md: 8 }}
    >
      <Circle size="64px" bg="brand.50" color="brand.600" mx="auto">
        <Icon as={HiOutlineAcademicCap} boxSize={7} />
      </Circle>
      <Text fontWeight={800} fontSize="xl" mt="4">
        This is for tutors
      </Text>
      <Text color="ink.600" fontSize="sm" mt="2">
        You're using a student account, so you can watch lessons, take quizzes and ask questions in your courses. Want
        to teach your own classes? Switch to a tutor account in Settings.
      </Text>
      <Flex gap="3" justify="center" mt="6" wrap="wrap">
        <Button as={Link} to="/courses" colorScheme="brand">
          My courses
        </Button>
        <Button as={Link} to="/settings?tab=account" variant="outline">
          Become a tutor
        </Button>
      </Flex>
    </Box>
  </Flex>
);

/** Route wrapper: tutors see the page, students see the notice. */
export const TutorOnlyRoute = () => (useIsStudent() ? <TutorOnlyNotice /> : <Outlet />);
