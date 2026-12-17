import {
  Modal,
  ModalOverlay,
  ModalContent,
  ModalHeader,
  ModalBody,
  ModalCloseButton,
  UseDisclosureProps,
  Button,
  ButtonGroup,
  Text,
  Flex,
  List,
  Circle,
  Icon,
} from "@chakra-ui/react";
import { HiOutlineBellSlash } from "react-icons/hi2";
import React from "react";
import { NotificationItem } from "../../";
import { NotificationItemProps } from "src/types";

interface NotificationModalProps extends UseDisclosureProps {
  notifications: NotificationItemProps[];
  unreadCount?: number;
  onMarkAllRead?: () => void;
}

type Filter = "all" | "unread";

const NotificationModal: React.FC<NotificationModalProps> = ({
  isOpen = false,
  onClose = () => undefined,
  notifications,
  unreadCount,
  onMarkAllRead,
}) => {
  const [filter, setFilter] = React.useState<Filter>("all");

  const unread = unreadCount ?? notifications.filter((n) => !n.isRead).length;
  const visible =
    filter === "all" ? notifications : notifications.filter((n) => !n.isRead);

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="md" isCentered={false}>
      <ModalOverlay bg="blackAlpha.200" />
      <ModalContent
        position="fixed"
        right={{ base: 0, md: "16px" }}
        top={{ base: 0, md: "12px" }}
        m="0"
        h={{ base: "100dvh", md: "calc(100dvh - 24px)" }}
        maxH="100dvh"
        w={{ base: "100%", md: "420px" }}
        maxW="100%"
        borderRadius={{ base: 0, md: "2xl" }}
        overflow="hidden"
        display="flex"
        flexDirection="column"
      >
        <ModalHeader pb="2" pr="12">
          <Text fontSize="xl" fontWeight={700} color="ink.900">
            Notifications
          </Text>
          <Flex mt="3" align="center" justify="space-between" gap="2">
            <ButtonGroup size="sm" isAttached variant="outline">
              <Button
                onClick={() => setFilter("all")}
                bg={filter === "all" ? "brand.50" : "transparent"}
                color={filter === "all" ? "brand.700" : "ink.600"}
                borderColor="ink.200"
              >
                All
              </Button>
              <Button
                onClick={() => setFilter("unread")}
                bg={filter === "unread" ? "brand.50" : "transparent"}
                color={filter === "unread" ? "brand.700" : "ink.600"}
                borderColor="ink.200"
              >
                Unread{unread > 0 ? ` (${unread})` : ""}
              </Button>
            </ButtonGroup>

            <Button
              size="sm"
              variant="ghost"
              color="brand.600"
              fontWeight={600}
              isDisabled={unread === 0 || !onMarkAllRead}
              onClick={onMarkAllRead}
            >
              Mark all as read
            </Button>
          </Flex>
        </ModalHeader>
        <ModalCloseButton top="16px" />

        <ModalBody flex="1" overflowY="auto" px="3" pb="4">
          {visible.length === 0 ? (
            <Flex direction="column" align="center" textAlign="center" py="16" px="6">
              <Circle size="64px" bg="brand.50" color="brand.500" mb="4">
                <Icon as={HiOutlineBellSlash} boxSize={7} />
              </Circle>
              <Text fontWeight={700} color="ink.900">
                {filter === "unread" ? "No unread notifications" : "You're all caught up"}
              </Text>
              <Text color="ink.500" fontSize="sm" mt="1" maxW="280px">
                When someone messages you or shares a lesson, it will show up here.
              </Text>
            </Flex>
          ) : (
            <List>
              {visible.map((item, index) => (
                <NotificationItem
                  key={item.id || index}
                  notificationItem={item}
                  onAfterOpen={onClose}
                />
              ))}
            </List>
          )}
        </ModalBody>
      </ModalContent>
    </Modal>
  );
};

export default NotificationModal;
