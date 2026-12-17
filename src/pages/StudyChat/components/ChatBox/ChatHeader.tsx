import React from "react";
import {
  Box,
  Circle,
  Flex,
  IconButton,
  Image,
  Popover,
  PopoverContent,
  PopoverTrigger,
  Text,
} from "@chakra-ui/react";
import { BackButtonIcon, OptionIcon } from "../../assets/svgs";
import { ChatListData, ChatType } from "../../../../types/studyChat";
import { uniqueId } from "lodash";
import { StudyChatContext } from "../../context/StudyChat";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";
import {
  deleteChat,
  deleteStudyChat,
  fetchChats,
  fetchStudyChats,
} from "src/api-endpoints/studyChat";
import { removeStorageItem } from "src/utils/generics";
import { CHAT_CONTACT_KEY } from "src/data/constants";
import { useStoreDispatch, useStoreSelector } from "src/redux/hooks";

interface ChatHeaderProps {
  data: ChatListData;
}
const ChatHeader: React.FC<ChatHeaderProps> = ({ data }) => {
  const { updateStudyChatValues } = React.useContext(StudyChatContext);
  const dispatch = useStoreDispatch();
  const [_, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const location = useLocation();
  const user = useStoreSelector((state) => state.user);

  const handleClose = () => {
    setSearchParams("", { replace: true });
    updateStudyChatValues({ activeChat: null, isChatDetailFlyout: false });
  };

  // Opening a chat from the list pushes a history entry, so stepping back is the
  // honest way out and matches what the hardware back button does. A chat
  // reached by deep link (invite, shared URL) has nothing behind it to pop.
  const handleBack = () => {
    if (location.key === "default") handleClose();
    else navigate(-1);
  };

  const handleDeleteChat = async () => {
    try {
      if (data.type === ChatType.Single) await deleteChat(data.id);
      else await deleteStudyChat(data.id);
      handleClose();
      removeStorageItem(CHAT_CONTACT_KEY);
      dispatch(fetchChats());
      dispatch(fetchStudyChats());
      toast.success("Chat deleted");
    } catch (error: any) {
      toast.error(
        error?.response?.data?.message || "Couldn't delete this chat. Try again."
      );
    }
  };

  return (
    <Flex
      h="94px"
      w="100%"
      bg="#F3ECF8"
      justifyContent="center"
      alignItems="center"
      position="relative"
      zIndex={10000}
    >
      <Flex
        w="100%"
        alignItems="center"
        justifyContent="space-between"
        p="0 16px"
      >
        <Flex gap={["8px", "12px"]} align="center" minW={0}>
          <IconButton
            aria-label="Back to chats"
            icon={<BackButtonIcon />}
            onClick={handleBack}
            bg="transparent"
            minW="auto"
            h="auto"
            p="0"
            flexShrink={0}
            transition="transform 0.15s ease"
            _hover={{ bg: "transparent", transform: "translateX(-2px)" }}
            _active={{ bg: "transparent" }}
          />

          <Circle size="50px" overflow="hidden" bg="#808080" flexShrink={0}>
            <Image
              src={data?.img || "https://picsum.photos/50/50"}
              alt={data?.slug}
            />
          </Circle>

          <Box
            w="100%"
            minW={{
              base: "0",
              xl: "442px",
            }}
            maxW={{
              base: "200px",
              md: "300px",
              lg: "200px",
              xl: "442px",
            }}
            overflowX="hidden"
            cursor="pointer"
            onClick={() =>
              updateStudyChatValues({
                isChatDetailFlyout: true,
                activeChat: data,
              })
            }
          >
            <Text fontSize="14px" fontWeight="500" mb="8px">
              {data?.username || data?.name}
            </Text>

            {data?.members ? (
              <Flex
                gap="3px"
                whiteSpace="nowrap"
                textOverflow="ellipsis"
                overflow="hidden"
              >
                {data.members.map(({ username, name, _id }, index, arr) => (
                  <Text key={uniqueId("header-contact-list")} fontSize="14px">
                    {user.data?._id === _id ? "You" : username || name}
                    {index !== arr.length - 1 ? "," : "."}
                  </Text>
                ))}
              </Flex>
            ) : (
              <Text fontSize="12px">{data.description}</Text>
            )}
          </Box>
        </Flex>

        <Popover placement="bottom-start" offset={[-20, -10]}>
          <PopoverTrigger>
            <IconButton
              bg="transparent"
              _hover={{
                bg: "transparent",
              }}
              aria-label="option"
              icon={<OptionIcon />}
            />
          </PopoverTrigger>

          <PopoverContent w="max-content" overflow="hidden" p="2px">
            <Box
              as="button"
              fontSize="12px"
              padding="6px 14px"
              onClick={handleClose}
              textAlign={"start"}
              _hover={{
                bg: "#eee",
              }}
            >
              Close
            </Box>
            <Box
              as="button"
              fontSize="12px"
              padding="6px 14px"
              textAlign={"start"}
              display={"none"}
              onClick={handleDeleteChat}
              _hover={{
                bg: "#eee",
              }}
            >
              Delete
            </Box>
          </PopoverContent>
        </Popover>
      </Flex>
    </Flex>
  );
};

export default ChatHeader;
