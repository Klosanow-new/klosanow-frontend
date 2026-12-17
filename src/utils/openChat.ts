/**
 * The id of the conversation the user has open right now, if any. Set by the
 * Study Chat page; read by the new-message handler so a message in the chat
 * you're already reading doesn't also pop a toast.
 */
let openChatId: string | null = null;

export const setOpenChatId = (id: string | null) => {
  openChatId = id;
};

export const getOpenChatId = () => openChatId;
