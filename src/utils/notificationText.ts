import { NotificationKind, ServerNotification } from "src/api-endpoints/notifications/inbox";

const WHAT: Record<NotificationKind, string> = {
  message: "a message",
  lesson: "a video lesson",
  photo: "a photo",
  video: "a video",
  voice: "a voice note",
  document: "a document",
  attachment: "an attachment",
  course_lesson: "a new lesson",
};

export const senderName = (n: Pick<ServerNotification, "sender">): string => {
  const s = n.sender;
  const full = [s?.firstName, s?.lastName].filter(Boolean).join(" ").trim();
  return full || s?.username || "Someone";
};

/** "sent you a video lesson", "sent 3 messages in Biology class". */
export const notificationAction = (
  n: Pick<ServerNotification, "kind" | "count" | "chatType" | "chatTitle">,
): string => {
  if (n.chatType === "course")
    return `posted a new lesson${n.chatTitle ? ` in ${n.chatTitle}` : ""}`;
  const group = n.chatType === "studychat";
  const what =
    n.count > 1 ? `${n.count} messages` : WHAT[n.kind] ?? WHAT.message;
  return group
    ? `sent ${what}${n.chatTitle ? ` in ${n.chatTitle}` : ""}`
    : `sent you ${what}`;
};

/** Where clicking the notification goes: straight into that conversation. */
export const notificationLink = (
  n: Pick<ServerNotification, "chatId"> & Partial<Pick<ServerNotification, "chatType">>,
) => (n.chatType === "course" ? `/watch/${n.chatId}` : `/study-chat?chat=${n.chatId}`);
