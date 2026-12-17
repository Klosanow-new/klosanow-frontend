import React from "react";
import { Box, Flex } from "@chakra-ui/react";
import ChatList from "../../components/ChatList";
import ChatBox from "../../components/ChatBox";
import {
  DefaultValues,
  DefaultValuesProps,
  StudyChatContext,
} from "../../context/StudyChat";
import { ChatDetailFlyout } from "../../flyouts";
import useChatWebSocket from "src/hooks/useChatWebSocket";
import { getChatListData, getStudyChatListData } from "../../utils";
import { fetchChats, fetchStudyChats } from "src/api-endpoints/studyChat";
import { useStoreDispatch, useStoreSelector } from "src/redux/hooks";
import {
  getStorageItem,
  removeDuplicatesPreferWithId,
} from "src/utils/generics";
import { ChatData, ChatListData } from "src/types";
import { CHAT_CONTACT_KEY } from "src/data/constants";
import { useSearchParams } from "react-router-dom";
import { RemoveMemberModal } from "../../modals";
import LeaveChatGroupModal from "../../modals/LeaveChatGroupModal";
import { isChatUnread, useUnreadChats } from "src/utils/unreadChats";
import useLiveNotifications from "src/hooks/useLiveNotifications";
import { setOpenChatId } from "src/utils/openChat";

const StudyChat: React.FC = () => {
  const dispatch = useStoreDispatch();
  const { studyChats, chats } = useStoreSelector((state) => state["studyChat"]);
  const user = useStoreSelector((state) => state.user);
  const [searchParams, setSearchParams] = useSearchParams();
  const slug = searchParams.get("slug");

  const { eventType } = useChatWebSocket();

  const unread = useUnreadChats();

  const [state, setState] = React.useState<DefaultValuesProps>(DefaultValues);

  const handleStateUpdate = (newState: Partial<DefaultValuesProps>) =>
    setState((state) => ({ ...state, ...newState }));

  const storageChat = getStorageItem<ChatData>(CHAT_CONTACT_KEY);

  const studyChatList = React.useMemo(
    () => getStudyChatListData(studyChats.data),
    [studyChats]
  );

  const chatList = React.useMemo(() => {
    const chatData = chats.data ? chats.data : [];
    const baseList = [...(storageChat ? [storageChat] : []), ...chatData];
    return removeDuplicatesPreferWithId(
      getChatListData(baseList, user.data?._id || "")
    );
  }, [chats, storageChat, user]);

  const allChats = React.useMemo(
    () =>
      [...studyChatList, ...chatList].map((item) => ({
        ...item,
        has_unread: isChatUnread(item, unread, user.data?._id),
      })),
    [chatList, studyChatList, unread, user.data?._id]
  );

  const matchedChat = React.useMemo(() => {
    let newChat: ChatListData | null;
    if (slug)
      newChat = allChats.find((item) => item.slug === slug) as ChatListData;
    else newChat = null;
    return newChat;
  }, [chatList, studyChatList, slug]);

  // The `?slug=` param is the single source of truth for which chat is open, so
  // the browser/hardware back button closes it. `activeChat` is only a cache
  // that paints the panel before the chat list refetch resolves — it wins when
  // it matches the URL, and covers slugs the list can't resolve yet (invites).
  const chat = React.useMemo(() => {
    if (!slug) return null;
    if (state.activeChat?.slug === slug) return state.activeChat;
    return matchedChat || state.activeChat;
  }, [slug, state.activeChat, matchedChat]);

  // `?chat=<id>` (from a notification) opens that conversation: once the list
  // knows it, swap to its slug, keeping history clean with `replace`.
  const chatParam = searchParams.get("chat");
  React.useEffect(() => {
    if (!chatParam) return;
    const target = allChats.find((item) => item.id === chatParam);
    if (target?.slug)
      setSearchParams({ slug: target.slug }, { replace: true });
  }, [chatParam, allChats, setSearchParams]);

  // Tell the app which conversation is on screen, and clear its notifications.
  const { markChatRead: clearChatNotifications } = useLiveNotifications();
  React.useEffect(() => {
    const id = chat?.id ? String(chat.id) : null;
    setOpenChatId(id);
    if (id) clearChatNotifications(id);
    return () => setOpenChatId(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chat?.id]);

  // Leaving the chat also tears down the panels that hang off it.
  React.useEffect(() => {
    if (!slug && (state.activeChat || state.isChatDetailFlyout))
      handleStateUpdate({ activeChat: null, isChatDetailFlyout: false });
  }, [slug, state.activeChat, state.isChatDetailFlyout]);

  const handleFetchChats = React.useCallback(async () => {
    try {
      dispatch(fetchChats());
      dispatch(fetchStudyChats());
    } finally {
      handleStateUpdate({ isNewChat: false });
    }
  }, [dispatch]);

  // Load the list as soon as the page opens. The socket is shared and usually
  // already connected, so waiting for its next packet could take ~25 seconds.
  React.useEffect(() => {
    handleFetchChats();
  }, [handleFetchChats]);

  React.useEffect(() => {
    if (eventType === "ping" || eventType === "message" || state.isNewChat)
      handleFetchChats();
  }, [dispatch, eventType, state.isNewChat]);

  return (
    <StudyChatContext.Provider
      value={{
        ...state,
        updateStudyChatValues: handleStateUpdate,
      }}>
      <Box height="100%">
        <Flex width="100%" h="100%" position="relative">
          <ChatList list={allChats} />
          <ChatBox chat={chat} />
        </Flex>

        <ChatDetailFlyout />
        <RemoveMemberModal />
        <LeaveChatGroupModal />
      </Box>
    </StudyChatContext.Provider>
  );
};

export default StudyChat;
