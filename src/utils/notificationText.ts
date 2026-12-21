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
  course_announcement: "an announcement",
  course_question: "a question",
  course_answer: "an answer",
  course_reply: "a reply",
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
  if (n.chatType === "course") {
    const where = n.chatTitle ? ` in ${n.chatTitle}` : "";
    switch (n.kind) {
      case "course_announcement":
        return `posted an announcement${where}`;
      case "course_question":
        return `asked a question${where}`;
      case "course_answer":
        return `answered a question${where}`;
      case "course_reply":
        return `replied to a question${where}`;
      default:
        return `posted a new lesson${where}`;
    }
  }
  const group = n.chatType === "studychat";
  const what =
    n.count > 1 ? `${n.count} messages` : WHAT[n.kind] ?? WHAT.message;
  return group
    ? `sent ${what}${n.chatTitle ? ` in ${n.chatTitle}` : ""}`
    : `sent you ${what}`;
};

/** Where clicking the notification goes: straight into that conversation. */
export const notificationLink = (
  n: Pick<ServerNotification, "chatId"> & Partial<Pick<ServerNotification, "chatType" | "kind" | "course" | "lesson">>,
) => {
  if (n.chatType !== "course") return `/study-chat?chat=${n.chatId}`;
  if (n.kind === "course_announcement" && n.course) return `/courses/${n.course}?tab=announcements`;
  if (n.kind?.startsWith("course_") && n.kind !== "course_lesson" && n.lesson)
    return `/watch/${n.lesson}?q=${n.chatId}`;
  return `/watch/${n.chatId}`;
};

/** Short heading for course toasts and system notifications. */
export const courseNoticeTitle = (n: Pick<ServerNotification, "kind" | "chatTitle">) => {
  const label =
    n.kind === "course_announcement"
      ? "Announcement"
      : n.kind === "course_question"
      ? "New question"
      : n.kind === "course_answer"
      ? "New answer"
      : n.kind === "course_reply"
      ? "New reply"
      : "New lesson";
  return n.chatTitle ? `${label} · ${n.chatTitle}` : label;
};
