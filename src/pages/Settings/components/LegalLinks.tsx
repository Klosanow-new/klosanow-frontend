import { Box, Circle, Flex, Icon, Stack, Text } from "@chakra-ui/react";
import {
  HiArrowTopRightOnSquare,
  HiOutlineDocumentText,
  HiOutlineShieldCheck,
} from "react-icons/hi2";

const docs = [
  {
    title: "Terms of Use",
    description:
      "The rules for using Klosanow: your account, the lessons you create and share, and what we're each responsible for.",
    href: "https://www.klosanow.com/terms",
    icon: HiOutlineDocumentText,
  },
  {
    title: "Privacy Policy",
    description: "What information we collect, how we use it and how we keep it safe.",
    href: "https://www.klosanow.com/privacy",
    icon: HiOutlineShieldCheck,
  },
];

const LegalLinks = () => (
  <Box maxW="640px">
    <Text fontSize="xl" fontWeight={700} color="ink.900" mb="1">
      Terms &amp; conditions
    </Text>
    <Text fontSize="sm" color="ink.500" mb="6">
      By using Klosanow you agree to these documents. They open in a new tab.
    </Text>
    <Stack spacing="4">
      {docs.map((d) => (
        <Flex
          key={d.title}
          as="a"
          href={d.href}
          target="_blank"
          rel="noopener noreferrer"
          gap="4"
          p="5"
          bg="white"
          borderRadius="2xl"
          border="1px solid"
          borderColor="ink.100"
          boxShadow="card"
          transition="box-shadow 0.2s ease"
          _hover={{ boxShadow: "cardHover" }}
          align="flex-start"
        >
          <Circle size="44px" bg="brand.50" color="brand.600" flexShrink={0}>
            <Icon as={d.icon} boxSize={5} />
          </Circle>
          <Box flex="1">
            <Text fontWeight={700} color="ink.900" mb="1">
              {d.title}
            </Text>
            <Text fontSize="sm" color="ink.500">
              {d.description}
            </Text>
          </Box>
          <Icon as={HiArrowTopRightOnSquare} boxSize={5} color="ink.400" mt="3" />
        </Flex>
      ))}
    </Stack>
  </Box>
);

export default LegalLinks;
