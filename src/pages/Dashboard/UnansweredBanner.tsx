import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Button, Circle, Flex, Icon, Text } from "@chakra-ui/react";
import { HiOutlineChatBubbleLeftRight } from "react-icons/hi2";
import { TEACHING_SUMMARY_KEY, getTeachingSummary } from "src/api-endpoints/courses";

/** "3 questions are waiting for your answer", linking to the course with the most. */
const UnansweredBanner = () => {
  const summary = useQuery({ queryKey: TEACHING_SUMMARY_KEY, queryFn: getTeachingSummary, refetchInterval: 120_000 });
  const n = summary.data?.unanswered ?? 0;
  if (!n) return null;
  const top = Object.entries(summary.data!.unansweredByCourse).sort((a, b) => b[1] - a[1])[0]?.[0];
  return (
    <Flex
      align={{ base: "flex-start", sm: "center" }}
      justify="space-between"
      gap="3"
      direction={{ base: "column", sm: "row" }}
      bg="white"
      border="1px solid"
      borderColor="brand.200"
      borderRadius="2xl"
      boxShadow="card"
      px="5"
      py="4"
      mb="5"
    >
      <Flex align="center" gap="3">
        <Circle size="40px" bg="brand.50" color="brand.600" flexShrink={0}>
          <Icon as={HiOutlineChatBubbleLeftRight} boxSize={5} />
        </Circle>
        <Text fontWeight={700} color="ink.900">
          {n} student {n === 1 ? "question is" : "questions are"} waiting for your answer
        </Text>
      </Flex>
      <Button as={Link} to={top ? `/courses/${top}?tab=qa` : "/courses"} colorScheme="brand" size="sm" flexShrink={0}>
        Answer now
      </Button>
    </Flex>
  );
};

export default UnansweredBanner;
