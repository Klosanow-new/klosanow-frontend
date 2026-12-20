import React, { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Avatar,
  Badge,
  Box,
  Button,
  Flex,
  FormControl,
  FormErrorMessage,
  FormHelperText,
  FormLabel,
  Heading,
  HStack,
  Icon,
  Image,
  Input,
  Skeleton,
  Stack,
  Text,
} from "@chakra-ui/react";
import { HiOutlineCheckBadge, HiOutlineLockClosed, HiOutlinePlayCircle, HiOutlineShieldCheck } from "react-icons/hi2";
import toast from "react-hot-toast";
import logo from "src/assets/SplashScreenImg/SplashLogo.png";
import { apiError, getJoinPreview, joinCourse } from "src/api-endpoints/courses";
import { coursePageUrl, joinPageUrl } from "src/data/pageUrl";
import { useStoreSelector } from "src/redux/hooks";
import { setPendingJoin } from "src/utils/constant";
import CourseCover from "./components/CourseCover";

const Shell = ({ children }: { children: React.ReactNode }) => (
  <Box minH="100dvh" bg="ink.50" px="4" py={{ base: 6, md: 10 }}>
    <Flex justify="center" mb={{ base: 6, md: 8 }}>
      <Link to="/">
        <Image src={logo} alt="Klosanow" h="32px" />
      </Link>
    </Flex>
    <Box maxW="560px" mx="auto">
      {children}
    </Box>
    <Text textAlign="center" fontSize="xs" color="ink.400" mt="8">
      Klosanow · video lessons for classrooms
    </Text>
  </Box>
);

const Card = ({ children }: { children: React.ReactNode }) => (
  <Box bg="white" borderRadius="3xl" border="1px solid" borderColor="ink.100" boxShadow="card" overflow="hidden">
    {children}
  </Box>
);

const JoinCoursePage = () => {
  const { code = "" } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const user = useStoreSelector((state) => state.user?.data);

  const preview = useQuery({
    queryKey: ["join", code, !!user],
    queryFn: () => getJoinPreview(code),
    retry: false,
  });

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [matric, setMatric] = useState("");
  const [touched, setTouched] = useState(false);
  const [joining, setJoining] = useState(false);

  useEffect(() => {
    if (!user) return;
    setFullName((v) => v || [user.firstName, user.lastName].filter(Boolean).join(" "));
    setEmail((v) => v || user.email || "");
  }, [user]);

  const c = preview.data;
  const mode = c?.matricNumber ?? "optional";
  const nameError = touched && fullName.trim().length < 3 ? "Enter your full name" : "";
  const emailError = touched && !/^\S+@\S+\.\S+$/.test(email.trim()) ? "Enter a valid email address" : "";
  const matricError = touched && mode === "required" && !matric.trim() ? "Enter your matric number" : "";

  const goSignUp = (path: string) => {
    setPendingJoin(joinPageUrl(code));
    navigate(path);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setTouched(true);
    if (fullName.trim().length < 3 || !/^\S+@\S+\.\S+$/.test(email.trim())) return;
    if (mode === "required" && !matric.trim()) return;
    setJoining(true);
    try {
      const out = await joinCourse(code, {
        fullName: fullName.trim(),
        email: email.trim(),
        matricNumber: mode === "off" ? "" : matric.trim(),
      });
      await queryClient.invalidateQueries(["courses"]);
      toast.success(`You're enrolled in ${c?.title}`);
      navigate(coursePageUrl(out?.courseId || c!._id), { replace: true });
    } catch (error) {
      toast.error(apiError(error));
      setJoining(false);
    }
  };

  if (preview.isLoading) {
    return (
      <Shell>
        <Card>
          <Skeleton h="180px" />
          <Stack p="7" spacing="3">
            <Skeleton h="24px" w="60%" />
            <Skeleton h="16px" />
            <Skeleton h="48px" mt="4" />
          </Stack>
        </Card>
      </Shell>
    );
  }

  if (preview.isError || !c) {
    return (
      <Shell>
        <Card>
          <Flex direction="column" align="center" textAlign="center" gap="3" p="10">
            <Icon as={HiOutlineLockClosed} boxSize={10} color="ink.300" />
            <Heading fontSize="xl">This link doesn't work</Heading>
            <Text color="ink.500" fontSize="sm" maxW="360px">
              {apiError(preview.error, "The course may have been deleted, or the tutor made a new link.")} Ask your tutor for the latest link.
            </Text>
          </Flex>
        </Card>
      </Shell>
    );
  }

  const header = (
    <>
      <CourseCover title={c.title} code={c.code} coverUrl={c.coverUrl} h="170px" />
      <Box px={{ base: 5, md: 8 }} pt="6">
        <HStack spacing="2" mb="2">
          {c.code && (
            <Badge colorScheme="purple" borderRadius="md" px="2">
              {c.code}
            </Badge>
          )}
          <HStack spacing="1" color="ink.500" fontSize="xs">
            <Icon as={HiOutlinePlayCircle} />
            <Text>
              {c.lessonCount} {c.lessonCount === 1 ? "lesson" : "lessons"}
            </Text>
          </HStack>
        </HStack>
        <Heading fontSize={{ base: "2xl", md: "28px" }} lineHeight="1.2">
          {c.title}
        </Heading>
        <HStack spacing="2" mt="3">
          <Avatar size="xs" name={c.tutor.name} src={c.tutor.photoURL} />
          <Text fontSize="sm" color="ink.600">
            with <b>{c.tutor.name}</b>
          </Text>
        </HStack>
        {c.description && (
          <Text fontSize="sm" color="ink.600" mt="4" whiteSpace="pre-line" noOfLines={6}>
            {c.description}
          </Text>
        )}
      </Box>
    </>
  );

  // Signed out: explain, then send them through sign-up and back here.
  if (!user || !c.viewer) {
    return (
      <Shell>
        <Card>
          {header}
          <Box px={{ base: 5, md: 8 }} py="7">
            <Box bg="brand.50" borderRadius="xl" p="4" mb="5">
              <Text fontWeight={700} fontSize="sm" color="ink.900">
                You've been invited to join this course
              </Text>
              <Text fontSize="sm" color="ink.600" mt="1">
                Create a free Klosanow account (or sign in), then confirm your details to enrol. It takes about a minute.
              </Text>
            </Box>
            <Stack spacing="3">
              <Button colorScheme="brand" size="lg" onClick={() => goSignUp("/sign-up")}>
                Create account and join
              </Button>
              <Button variant="outline" size="lg" onClick={() => goSignUp("/sign-in")}>
                I already have an account
              </Button>
            </Stack>
          </Box>
        </Card>
      </Shell>
    );
  }

  if (c.viewer.isTutor || c.viewer.enrolled) {
    return (
      <Shell>
        <Card>
          {header}
          <Box px={{ base: 5, md: 8 }} py="7">
            <HStack spacing="3" bg="green.50" borderRadius="xl" p="4" mb="5">
              <Icon as={HiOutlineCheckBadge} boxSize={6} color="green.600" />
              <Text fontSize="sm" color="green.800" fontWeight={600}>
                {c.viewer.isTutor ? "This is your course. Students who open this link can enrol." : "You're already enrolled in this course."}
              </Text>
            </HStack>
            <Button colorScheme="brand" size="lg" w="full" onClick={() => navigate(coursePageUrl(c._id), { replace: true })}>
              Open course
            </Button>
          </Box>
        </Card>
      </Shell>
    );
  }

  if (!c.joinOpen) {
    return (
      <Shell>
        <Card>
          {header}
          <Box px={{ base: 5, md: 8 }} py="7">
            <Box bg="ink.50" borderRadius="xl" p="4">
              <Text fontWeight={700} fontSize="sm">
                This course isn't taking new students right now
              </Text>
              <Text fontSize="sm" color="ink.600" mt="1">
                Ask your tutor to reopen it, then try this link again.
              </Text>
            </Box>
          </Box>
        </Card>
      </Shell>
    );
  }

  return (
    <Shell>
      <Card>
        {header}
        <Box as="form" onSubmit={submit} px={{ base: 5, md: 8 }} py="7" noValidate>
          <Text fontWeight={700} color="ink.900" mb="1">
            Confirm your details
          </Text>
          <Text fontSize="sm" color="ink.500" mb="5">
            Your tutor uses these to keep track of who's in the class.
          </Text>
          <Stack spacing="4">
            <FormControl isInvalid={!!nameError} isRequired>
              <FormLabel fontSize="sm" fontWeight={600} color="ink.700">
                Full name
              </FormLabel>
              <Input value={fullName} onChange={(e) => setFullName(e.target.value)} autoComplete="name" size="lg" />
              <FormErrorMessage>{nameError}</FormErrorMessage>
            </FormControl>
            <FormControl isInvalid={!!emailError} isRequired>
              <FormLabel fontSize="sm" fontWeight={600} color="ink.700">
                Email address
              </FormLabel>
              <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" size="lg" />
              <FormErrorMessage>{emailError}</FormErrorMessage>
            </FormControl>
            {mode !== "off" && (
              <FormControl isInvalid={!!matricError} isRequired={mode === "required"}>
                <FormLabel fontSize="sm" fontWeight={600} color="ink.700">
                  Matric number{mode === "optional" ? " (optional)" : ""}
                </FormLabel>
                <Input value={matric} onChange={(e) => setMatric(e.target.value.toUpperCase())} placeholder="e.g. EDU/2024/0153" size="lg" />
                {matricError ? (
                  <FormErrorMessage>{matricError}</FormErrorMessage>
                ) : (
                  <FormHelperText fontSize="xs">
                    {mode === "required" ? "Your tutor needs this to identify you." : "Add it if you're a university student."}
                  </FormHelperText>
                )}
              </FormControl>
            )}
          </Stack>
          <Button type="submit" colorScheme="brand" size="lg" w="full" mt="7" isLoading={joining} loadingText="Joining">
            Join course
          </Button>
          <HStack spacing="2" justify="center" mt="4" color="ink.400" fontSize="xs">
            <Icon as={HiOutlineShieldCheck} />
            <Text>Only your tutor can see these details.</Text>
          </HStack>
        </Box>
      </Card>
    </Shell>
  );
};

export default JoinCoursePage;
