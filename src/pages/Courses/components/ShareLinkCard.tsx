import { Box, Button, Flex, Icon, Input, InputGroup, Text, useClipboard } from "@chakra-ui/react";
import { HiCheck, HiOutlineLink, HiOutlineShare } from "react-icons/hi2";
import toast from "react-hot-toast";
import { shareableJoinUrl } from "src/data/pageUrl";

const ShareLinkCard = ({ joinCode, title, joinOpen }: { joinCode: string; title: string; joinOpen: boolean }) => {
  const url = shareableJoinUrl(joinCode);
  const { hasCopied, onCopy } = useClipboard(url);
  const canShare = typeof navigator !== "undefined" && !!navigator.share;

  return (
    <Box bg="brand.50" border="1px solid" borderColor="brand.100" borderRadius="2xl" p={{ base: 4, md: 5 }}>
      <Flex align="center" gap="2" mb="1">
        <Icon as={HiOutlineLink} color="brand.600" />
        <Text fontWeight={700} color="ink.900">
          Join link
        </Text>
      </Flex>
      <Text fontSize="sm" color="ink.600" mb="3">
        {joinOpen
          ? "Share this link with your students. They sign up (if they're new), confirm their details and are enrolled."
          : "This course is closed to new students. Existing students keep access. Reopen it in Settings."}
      </Text>
      <Flex gap="2" direction={{ base: "column", sm: "row" }}>
        <InputGroup>
          <Input value={url} isReadOnly bg="white" fontSize="sm" onFocus={(e) => e.target.select()} aria-label="Join link" />
        </InputGroup>
        <Button
          colorScheme="brand"
          flexShrink={0}
          leftIcon={hasCopied ? <HiCheck /> : undefined}
          onClick={() => {
            onCopy();
            toast.success("Link copied");
          }}
        >
          {hasCopied ? "Copied" : "Copy link"}
        </Button>
        {canShare && (
          <Button
            variant="soft"
            flexShrink={0}
            leftIcon={<HiOutlineShare />}
            onClick={() => navigator.share({ title, text: `Join ${title} on Klosanow`, url }).catch(() => null)}
          >
            Share
          </Button>
        )}
      </Flex>
    </Box>
  );
};

export default ShareLinkCard;
