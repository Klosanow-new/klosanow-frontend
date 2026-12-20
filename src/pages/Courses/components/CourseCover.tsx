import { Box, Flex, Image, Text } from "@chakra-ui/react";

const PALETTE = ["#7B58F4", "#5B3FD6", "#D9927B", "#3E9C8F", "#3F6FD8", "#B5527A"];

const colourFor = (seed: string) => {
  let h = 0;
  for (const ch of seed) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return PALETTE[h % PALETTE.length];
};

interface Props {
  title: string;
  code?: string;
  coverUrl?: string;
  h?: string | Record<string, string>;
  rounded?: string;
}

/** The course image, or a tidy coloured block with the course code. */
const CourseCover = ({ title, code, coverUrl, h = "140px", rounded = "0" }: Props) => {
  if (coverUrl) {
    return (
      <Image
        src={coverUrl}
        alt=""
        w="full"
        h={h}
        objectFit="cover"
        borderRadius={rounded}
        bg="ink.100"
      />
    );
  }
  const bg = colourFor(code || title);
  return (
    <Flex
      h={h}
      w="full"
      bg={bg}
      borderRadius={rounded}
      align="flex-end"
      p="4"
      position="relative"
      overflow="hidden"
    >
      <Box
        position="absolute"
        right="-30px"
        top="-30px"
        boxSize="140px"
        borderRadius="full"
        bg="whiteAlpha.200"
      />
      <Box
        position="absolute"
        right="40px"
        bottom="-50px"
        boxSize="110px"
        borderRadius="full"
        bg="whiteAlpha.100"
      />
      <Text
        position="relative"
        color="white"
        fontWeight={800}
        fontSize="2xl"
        letterSpacing="-0.02em"
        noOfLines={1}
      >
        {code || title.slice(0, 18)}
      </Text>
    </Flex>
  );
};

export default CourseCover;
