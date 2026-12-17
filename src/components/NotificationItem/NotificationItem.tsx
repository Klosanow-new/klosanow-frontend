import { Avatar, Box, Circle, Flex, ListItem, Text } from "@chakra-ui/react";
import { NotificationItemProps } from "../../types/components/componetInterface";

export default function NotificationItem({
  notificationItem,
  onAfterOpen,
}: {
  notificationItem: NotificationItemProps;
  /** e.g. close the panel the item sits in. */
  onAfterOpen?: () => void;
}) {
  const { name, action, preview, time, backgroundImageUrl, isRead, onOpen } =
    notificationItem;
  const clickable = !!onOpen;

  const open = () => {
    if (!onOpen) return;
    onOpen();
    onAfterOpen?.();
  };

  return (
    <ListItem
      borderBottom="1px solid"
      borderColor="ink.100"
      _last={{ borderBottom: "none" }}
    >
      <Flex
        as={clickable ? "button" : "div"}
        onClick={open}
        w="100%"
        textAlign="left"
        align="center"
        gap="3"
        px="3"
        py="3.5"
        borderRadius="xl"
        bg={isRead ? "transparent" : "brand.50"}
        cursor={clickable ? "pointer" : "default"}
        transition="background 0.15s ease"
        _hover={clickable ? { bg: isRead ? "ink.50" : "brand.100" } : undefined}
        _focusVisible={{ outline: "2px solid", outlineColor: "brand.400" }}
        aria-label={`${name ?? ""} ${action}${preview ? `: ${preview}` : ""}`}
      >
        <Avatar
          size="md"
          name={name}
          src={backgroundImageUrl}
          bg="brand.500"
          color="white"
          flexShrink={0}
        />

        <Box flex="1" minW="0">
          <Text fontSize="sm" color="ink.900" lineHeight="1.4" noOfLines={2}>
            <Text as="span" fontWeight={700}>
              {name}
            </Text>{" "}
            {action}
          </Text>
          {preview ? (
            <Text fontSize="sm" color="ink.500" noOfLines={1} mt="0.5">
              {preview}
            </Text>
          ) : null}
          <Text fontSize="xs" color={isRead ? "ink.400" : "brand.600"} mt="1" fontWeight={isRead ? 400 : 600}>
            {time}
          </Text>
        </Box>

        {!isRead && <Circle size="10px" bg="brand.500" flexShrink={0} aria-label="Unread" />}
      </Flex>
    </ListItem>
  );
}
