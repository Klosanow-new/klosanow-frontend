import React from "react";
import { io, Socket } from "socket.io-client";
import * as webSocketUrls from "src/data/apiUrl";
import { getToken } from "src/utils/constant";
import { NewMessagePayload } from "src/types";

// One socket per signed-in user, shared by every component that uses this
// hook. Before, each caller opened its own connection (5–6 per user).
let shared: { socket: Socket; token: string; users: number } | null = null;

const acquireSocket = (url: string, token: string): Socket => {
  if (shared && shared.token !== token) {
    shared.socket.disconnect();
    shared = null;
  }
  if (!shared) {
    const socket = io(url, {
      query: { token },
      withCredentials: true,
      // The API runs as several processes behind one address. Long-polling
      // spreads its requests across them and loses the session, so connect
      // with a WebSocket straight away: one connection, one process.
      transports: ["websocket"],
    });
    shared = { socket, token, users: 0 };
  }
  shared.users += 1;
  return shared.socket;
};

const releaseSocket = (socket: Socket) => {
  if (!shared || shared.socket !== socket) return;
  shared.users -= 1;
  if (shared.users <= 0) {
    shared.socket.disconnect();
    shared = null;
  }
};

const useChatWebSocket = () => {
  // Set VITE_SOCKET_URL to point chat at a different API host.
  const url = import.meta.env.VITE_SOCKET_URL || "wss://api.klosanow.com";
  const [isConnected, setConnected] = React.useState(false);
  const [eventType, setEvent] = React.useState<"message" | "ping" | null>(null);

  const token = getToken();
  const socketRef = React.useRef<Socket | null>(null);

  React.useEffect(() => {
    if (!token) return;

    const socket = acquireSocket(url, token);
    socketRef.current = socket;
    setConnected(socket.connected);

    const onConnect = () => setConnected(true);
    const onDisconnect = () => setConnected(false);
    socket.on("connect", onConnect);
    socket.on("disconnect", onDisconnect);

    // packet events (the engine is replaced on reconnect, so follow it)
    const handleEvent = (packet: { type: string }) => {
      const event = packet.type;
      if (event.includes("message")) setEvent("message");
      else if (event.includes("ping")) setEvent("ping");
      else setEvent(null);
    };
    let engine = socket.io.engine;
    engine?.on("packet", handleEvent);
    const onOpen = () => {
      engine?.off("packet", handleEvent);
      engine = socket.io.engine;
      engine?.on("packet", handleEvent);
    };
    socket.io.on("open", onOpen);

    return () => {
      socket.off("connect", onConnect);
      socket.off("disconnect", onDisconnect);
      socket.io.off("open", onOpen);
      engine?.off("packet", handleEvent);
      socketRef.current = null;
      releaseSocket(socket);
    };
  }, [url, token]);

  const emit = (event: string, data?: any) =>
    socketRef.current?.emit(event, data);

  const on = (event: string, cb: (data: any) => void) => {
    socketRef.current?.on(event, cb);
    return () => socketRef.current?.off(event, cb);
  };

  const disconnectWebSocket = () => {
    if (shared) {
      shared.socket.disconnect();
      shared = null;
    }
    setConnected(false);
  };

  return {
    isConnected,
    eventType,
    disconnectWebSocket,

    // Incoming messages addressed to this user. Attach this in exactly one
    // place — this hook opens a socket per call, so a listener added in a
    // component that renders alongside another consumer fires more than once.
    onNewMessage: (cb: (data: NewMessagePayload) => void) => {
      const offs = webSocketUrls.newMessageWebSocketUrls.map((event) =>
        on(event, cb)
      );
      return () => offs.forEach((off) => off?.());
    },

    // The server's nudge that a notification (e.g. a new course lesson) arrived.
    onNotificationNudge: (cb: (data: { id?: string }) => void) =>
      on("notifications:new", cb),

    // ---- Chat methods ----
    getAllChats: (cb: (chats: any) => void) => {
      emit(webSocketUrls.allChatsWebSocketUrl);
      return on(webSocketUrls.allChatsWebSocketUrl, cb);
    },

    getChat: (chatId: string, cb: (messages: any) => void) => {
      emit(webSocketUrls.singleChatWebSocketUrl, { chatId });
      return on(webSocketUrls.singleChatWebSocketUrl, (res: any) =>
        cb(res.data)
      );
    },

    deleteChat: (chatId: string) =>
      emit(webSocketUrls.deleteChatWebSocketUrl, { chatId }),

    sendChatMessage: ({
      recipientId,
      message,
    }: {
      recipientId: string;
      message: string;
    }) => emit(webSocketUrls.sendChatWebSocketUrl, { recipientId, message }),

    // ---- Study Chat methods ----
    getAllStudyChats: (cb: (chats: any) => void) => {
      emit(webSocketUrls.allStudyChatsWebSocketUrl);
      return on(webSocketUrls.allStudyChatsWebSocketUrl, cb);
    },

    getStudyChat: (studyChatId: string, cb: (messages: any) => void) => {
      emit(webSocketUrls.singleStudyChatWebSocketUrl, { studyChatId });
      return on(webSocketUrls.singleStudyChatWebSocketUrl, (res: any) =>
        cb(res.data)
      );
    },

    createStudyChat: ({
      title,
      photoUrl,
      members,
    }: {
      title: string;
      photoUrl: string;
      members: string[];
    }) =>
      emit(webSocketUrls.createStudyChatsWebSocketUrl, {
        title,
        photoUrl,
        members,
      }),

    deleteStudyChat: (studyChatId: string) =>
      emit(webSocketUrls.deleteStudyChatWebSocketUrl, { studyChatId }),

    addStudyChatMember: ({
      studyChatId,
      members,
    }: {
      studyChatId: string;
      members: string[];
    }) =>
      emit(webSocketUrls.addStudyChatMembersWebSocketUrl, {
        studyChatId,
        members,
      }),

    updateStudyChatPhoto: ({
      studyChatId,
      photoUrl,
    }: {
      studyChatId: string;
      photoUrl: string;
    }) =>
      emit(webSocketUrls.updateStudyChatPhotoWebSocketUrl, {
        studyChatId,
        photoUrl,
      }),

    sendStudyChatMessage: ({
      studyChatId,
      message,
    }: {
      studyChatId: string;
      message: string;
    }) =>
      emit(webSocketUrls.sendStudyChatWebSocketUrl, { studyChatId, message }),
  };
};

export default useChatWebSocket;
