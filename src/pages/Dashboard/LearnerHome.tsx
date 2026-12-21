import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  Badge,
  Box,
  Button,
  Circle,
  Flex,
  Grid,
  Heading,
  HStack,
  Icon,
  Image,
  Input,
  Progress,
  SimpleGrid,
  Skeleton,
  Stack,
  Text,
} from "@chakra-ui/react";
import {
  HiArrowRight,
  HiOutlineAcademicCap,
  HiOutlineChatBubbleLeftEllipsis,
  HiOutlineClipboardDocumentCheck,
  HiOutlineLockClosed,
  HiOutlineMegaphone,
  HiOutlinePlay,
} from "react-icons/hi2";
import { LEARNER_HOME_KEY, LearnerHome as Home, getLearnerHome } from "src/api-endpoints/courses";
import { coursePageUrl, takeQuizUrl, watchLessonPageUrl } from "src/data/pageUrl";
import { useStoreSelector } from "src/redux/hooks";
import CourseCover from "../Courses/components/CourseCover";

const greeting = () => {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
};

const ago = (iso: string) => {
  const s = (Date.now() - new Date(iso).getTime()) / 1000;
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  if (s < 7 * 86400) return `${Math.floor(s / 86400)}d ago`;
  return new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "short" });
};

const courseName = (c: { code?: string; title: string } | null) => (c ? c.code || c.title : "");

const Panel = ({ title, icon, children, action }: { title: string; icon: any; children: React.ReactNode; action?: React.ReactNode }) => (
  <Box bg="white" borderRadius="2xl" border="1px solid" borderColor="ink.100" boxShadow="card" p={{ base: 4, md: 5 }}>
    <Flex justify="space-between" align="center" mb="4">
      <HStack spacing="2">
        <Icon as={icon} boxSize={5} color="brand.500" />
        <Text fontWeight={800} color="ink.900">
          {title}
        </Text>
      </HStack>
      {action}
    </Flex>
    {children}
  </Box>
);

/** Paste a join link or code from the tutor. */
const JoinBox = () => {
  const navigate = useNavigate();
  const [value, setValue] = useState("");
  const code = value.trim().split("/join/").pop()?.split(/[?#/]/)[0] ?? "";
  return (
    <Flex
      as="form"
      gap="2"
      onSubmit={(e: React.FormEvent) => {
        e.preventDefault();
        if (code) navigate(`/join/${code}`);
      }}
      direction={{ base: "column", sm: "row" }}
    >
      <Input
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder="Paste your join link or code"
        bg="white"
        aria-label="Join link or code"
      />
      <Button type="submit" colorScheme="brand" isDisabled={!code} flexShrink={0}>
        Join course
      </Button>
    </Flex>
  );
};

const LearnerHome = () => {
  const user = useStoreSelector((s) => s.user?.data);
  const home = useQuery({ queryKey: LEARNER_HOME_KEY, queryFn: getLearnerHome, refetchOnWindowFocus: true });
  const d: Home | undefined = home.data;
  const first = user?.firstName || user?.username || "";

  return (
    <Box w="full" maxW="1180px" mx="auto" px={{ base: 4, md: 6, xl: 8 }} py={{ base: 5, md: 8 }}>
      <Heading fontSize={{ base: "2xl", md: "3xl" }} color="ink.900">
        {greeting()}
        {first ? `, ${first}` : ""}
      </Heading>
      <Text color="ink.500" mt="1">
        {d?.courses.length ? "Here's what's waiting for you in your courses." : "Welcome to Klosanow."}
      </Text>

      {home.isLoading ? (
        <Stack spacing="4" mt="8">
          <Skeleton h="180px" borderRadius="2xl" />
          <Skeleton h="220px" borderRadius="2xl" />
        </Stack>
      ) : !d?.courses.length ? (
        <Box mt="8" bg="white" borderRadius="2xl" border="1px solid" borderColor="ink.100" boxShadow="card" p={{ base: 6, md: 10 }} textAlign="center">
          <Circle size="72px" bg="brand.50" color="brand.600" mx="auto">
            <Icon as={HiOutlineAcademicCap} boxSize={8} />
          </Circle>
          <Heading fontSize="xl" mt="4">
            Join your first course
          </Heading>
          <Text color="ink.600" fontSize="sm" mt="2" maxW="420px" mx="auto">
            Your tutor shares a join link for each course. Open it, or paste it here, and the course will appear on this page.
          </Text>
          <Box maxW="460px" mx="auto" mt="6">
            <JoinBox />
          </Box>
        </Box>
      ) : (
        <Stack spacing="6" mt="6">
          {/* Continue watching */}
          {d.continueWatching.length > 0 && (
            <Panel title="Continue learning" icon={HiOutlinePlay}>
              <SimpleGrid columns={{ base: 1, sm: 2, lg: 4 }} spacing="4">
                {d.continueWatching.map((l) => (
                  <Box key={l._id} as={Link} to={watchLessonPageUrl(l._id)} role="group" borderRadius="xl" overflow="hidden" border="1px solid" borderColor="ink.100" _hover={{ borderColor: "brand.300", boxShadow: "md" }} transition="all 0.15s">
                    <Box position="relative" bg="ink.100" h="110px">
                      {l.thumbnailUrl && <Image src={l.thumbnailUrl} alt="" w="full" h="full" objectFit="cover" />}
                      <Circle size="40px" bg="whiteAlpha.900" color="brand.600" position="absolute" top="50%" left="50%" transform="translate(-50%,-50%)" boxShadow="md" _groupHover={{ bg: "brand.500", color: "white" }}>
                        <Icon as={HiOutlinePlay} boxSize={5} />
                      </Circle>
                      {l.percent > 0 && <Progress value={l.percent} size="xs" colorScheme="purple" position="absolute" bottom="0" left="0" right="0" />}
                    </Box>
                    <Box p="3">
                      <Text fontSize="xs" color="brand.600" fontWeight={700} noOfLines={1}>
                        {courseName(l.course)}
                      </Text>
                      <Text fontSize="sm" fontWeight={700} color="ink.900" noOfLines={2}>
                        {l.title}
                      </Text>
                      <Text fontSize="xs" color="ink.500" mt="1">
                        {l.percent > 0 ? `${l.percent}% watched` : "Not started"}
                      </Text>
                    </Box>
                  </Box>
                ))}
              </SimpleGrid>
            </Panel>
          )}

          <Grid templateColumns={{ base: "1fr", lg: "1.4fr 1fr" }} gap="6" alignItems="start">
            {/* Courses */}
            <Panel
              title="My courses"
              icon={HiOutlineAcademicCap}
              action={
                <Button as={Link} to="/courses" size="sm" variant="ghost" rightIcon={<HiArrowRight />}>
                  All
                </Button>
              }
            >
              <Stack spacing="3">
                {d.courses.map((c) => {
                  const pct = c.lessonCount ? Math.round((c.attended / c.lessonCount) * 100) : 0;
                  return (
                    <Flex key={c._id} as={Link} to={coursePageUrl(c._id)} gap="4" align="center" p="2" borderRadius="xl" _hover={{ bg: "ink.50" }}>
                      <Box w="88px" flexShrink={0} borderRadius="lg" overflow="hidden">
                        <CourseCover title={c.title} code={c.code} coverUrl={c.coverUrl} h="56px" />
                      </Box>
                      <Box flex="1" minW="0">
                        <HStack spacing="2">
                          <Text fontWeight={700} fontSize="sm" noOfLines={1}>
                            {c.code ? `${c.code} · ` : ""}
                            {c.title}
                          </Text>
                          {c.unreadAnnouncements > 0 && (
                            <Badge colorScheme="purple" borderRadius="full" textTransform="none" flexShrink={0}>
                              {c.unreadAnnouncements} new
                            </Badge>
                          )}
                        </HStack>
                        <Text fontSize="xs" color="ink.500" noOfLines={1}>
                          {c.tutor.name}
                        </Text>
                        <Flex align="center" gap="2" mt="1.5">
                          <Progress value={pct} size="xs" flex="1" borderRadius="full" colorScheme="purple" />
                          <Text fontSize="xs" color="ink.600" flexShrink={0}>
                            {c.attended}/{c.lessonCount} attended
                          </Text>
                        </Flex>
                      </Box>
                    </Flex>
                  );
                })}
              </Stack>
              <Box mt="4" pt="4" borderTop="1px solid" borderColor="ink.100">
                <Text fontSize="xs" color="ink.500" mb="2">
                  Got a join link for another course?
                </Text>
                <JoinBox />
              </Box>
            </Panel>

            <Stack spacing="6">
              {/* Quizzes */}
              {d.quizzesToTake.length > 0 && (
                <Panel title="Quizzes to take" icon={HiOutlineClipboardDocumentCheck}>
                  <Stack spacing="2">
                    {d.quizzesToTake.map((q) => (
                      <Flex key={q._id} as={Link} to={q.locked ? watchLessonPageUrl(q.lesson._id) : takeQuizUrl(q.lesson._id)} align="center" gap="3" p="2.5" borderRadius="xl" _hover={{ bg: "ink.50" }}>
                        <Circle size="34px" bg={q.locked ? "ink.50" : "brand.50"} color={q.locked ? "ink.400" : "brand.600"} flexShrink={0}>
                          <Icon as={q.locked ? HiOutlineLockClosed : HiOutlineClipboardDocumentCheck} />
                        </Circle>
                        <Box flex="1" minW="0">
                          <Text fontSize="sm" fontWeight={600} noOfLines={1}>
                            {q.lesson.title}
                          </Text>
                          <Text fontSize="xs" color="ink.500" noOfLines={1}>
                            {courseName(q.course)} · {q.questionCount} questions
                            {q.locked ? ` · watch the lesson first (${q.watchedPercent}%)` : ""}
                          </Text>
                        </Box>
                        {!q.locked && (
                          <Text fontSize="xs" fontWeight={700} color="brand.600" flexShrink={0}>
                            Start
                          </Text>
                        )}
                      </Flex>
                    ))}
                  </Stack>
                </Panel>
              )}

              {/* Announcements */}
              <Panel title="Announcements" icon={HiOutlineMegaphone}>
                {d.announcements.length ? (
                  <Stack spacing="3">
                    {d.announcements.map((a) => (
                      <Box key={a._id} as={Link} to={a.course ? `${coursePageUrl(a.course._id)}?tab=announcements` : "#"} p="3" borderRadius="xl" bg={a.read ? "white" : "brand.50"} border="1px solid" borderColor={a.read ? "ink.100" : "brand.100"} _hover={{ borderColor: "brand.300" }}>
                        <Flex justify="space-between" gap="2">
                          <Text fontSize="xs" color="brand.600" fontWeight={700} noOfLines={1}>
                            {courseName(a.course)} · {a.author}
                          </Text>
                          <Text fontSize="xs" color="ink.400" flexShrink={0}>
                            {ago(a.createdAt)}
                          </Text>
                        </Flex>
                        {a.title && (
                          <Text fontSize="sm" fontWeight={700} mt="0.5" noOfLines={1}>
                            {a.title}
                          </Text>
                        )}
                        <Text fontSize="sm" color="ink.700" noOfLines={2} mt="0.5">
                          {a.body}
                        </Text>
                      </Box>
                    ))}
                  </Stack>
                ) : (
                  <Text fontSize="sm" color="ink.500">
                    Nothing yet. Your tutors' announcements will show up here.
                  </Text>
                )}
              </Panel>

              {/* Answers */}
              {d.answers.length > 0 && (
                <Panel title="Answers to your questions" icon={HiOutlineChatBubbleLeftEllipsis}>
                  <Stack spacing="3">
                    {d.answers.map((a) => (
                      <Box key={a._id} as={Link} to={`${watchLessonPageUrl(a.lesson._id)}?q=${a._id}`} p="3" borderRadius="xl" border="1px solid" borderColor="ink.100" _hover={{ borderColor: "brand.300" }}>
                        <Text fontSize="xs" color="ink.500" noOfLines={1}>
                          {courseName(a.course)} · {a.lesson.title}
                        </Text>
                        <Text fontSize="sm" color="ink.700" noOfLines={1} mt="0.5">
                          You asked: “{a.question}”
                        </Text>
                        <Text fontSize="sm" color="ink.900" fontWeight={600} noOfLines={2} mt="1">
                          {a.answer}
                        </Text>
                      </Box>
                    ))}
                  </Stack>
                </Panel>
              )}
            </Stack>
          </Grid>
        </Stack>
      )}
    </Box>
  );
};

export default LearnerHome;
