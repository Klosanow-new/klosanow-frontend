import { Link } from "react-router-dom";
import { Avatar, Badge, Box, Flex, HStack, Icon, Text } from "@chakra-ui/react";
import { HiOutlinePlayCircle, HiOutlineUsers } from "react-icons/hi2";
import { CourseSummary } from "src/api-endpoints/courses";
import { coursePageUrl } from "src/data/pageUrl";
import CourseCover from "./CourseCover";

const CourseCard = ({ course, as }: { course: CourseSummary; as: "tutor" | "student" }) => (
  <Box
    as={Link}
    to={coursePageUrl(course._id)}
    bg="white"
    borderRadius="2xl"
    overflow="hidden"
    border="1px solid"
    borderColor="ink.100"
    boxShadow="card"
    transition="box-shadow 0.2s ease, transform 0.2s ease"
    _hover={{ boxShadow: "cardHover", transform: "translateY(-2px)" }}
    display="flex"
    flexDirection="column"
  >
    <CourseCover title={course.title} code={course.code} coverUrl={course.coverUrl} />
    <Flex direction="column" p="5" gap="2" flex="1">
      <HStack spacing="2">
        {course.code && (
          <Badge colorScheme="purple" variant="subtle" borderRadius="md" px="2">
            {course.code}
          </Badge>
        )}
        {as === "tutor" && !course.joinOpen && (
          <Badge colorScheme="gray" borderRadius="md" px="2">
            Closed to new students
          </Badge>
        )}
      </HStack>
      <Text fontWeight={700} fontSize="lg" color="ink.900" noOfLines={2} lineHeight="short">
        {course.title}
      </Text>
      {course.description && (
        <Text fontSize="sm" color="ink.500" noOfLines={2}>
          {course.description}
        </Text>
      )}
      <Box flex="1" />
      <Flex
        pt="3"
        mt="1"
        borderTop="1px solid"
        borderColor="ink.100"
        align="center"
        justify="space-between"
        fontSize="sm"
        color="ink.500"
      >
        <HStack spacing="1.5">
          <Icon as={HiOutlinePlayCircle} boxSize={4} />
          <Text>
            {course.lessonCount} {course.lessonCount === 1 ? "lesson" : "lessons"}
          </Text>
        </HStack>
        {as === "tutor" ? (
          <HStack spacing="1.5">
            <Icon as={HiOutlineUsers} boxSize={4} />
            <Text>
              {course.studentCount ?? 0} {course.studentCount === 1 ? "student" : "students"}
            </Text>
          </HStack>
        ) : (
          <HStack spacing="2">
            <Avatar size="2xs" name={course.tutor?.name} src={course.tutor?.photoURL} />
            <Text noOfLines={1} maxW="140px">
              {course.tutor?.name}
            </Text>
          </HStack>
        )}
      </Flex>
    </Flex>
  </Box>
);

export default CourseCard;
