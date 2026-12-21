import { getToken } from "src/utils/constant";
import { AxiosInstance as Axios } from "../../utils/axios";
import { notificationsApiRoute } from "src/data/apiUrl";

export type NotificationKind =
  | "message"
  | "lesson"
  | "photo"
  | "video"
  | "voice"
  | "document"
  | "attachment"
  | "course_lesson"
  | "course_announcement"
  | "course_question"
  | "course_answer"
  | "course_reply";

export interface ServerNotification {
  _id: string;
  sender?: {
    _id: string;
    firstName?: string;
    lastName?: string;
    username?: string;
    photoURL?: string;
  } | null;
  kind: NotificationKind;
  /** "course": a new course lesson; chatId is the lesson, chatTitle the course. */
  chatType: "chat" | "studychat" | "course";
  chatId: string;
  course?: string | null;
  /** Q&A notifications: the lesson the question is on (chatId is the question). */
  lesson?: string | null;
  chatTitle?: string;
  preview?: string;
  count: number;
  isRead: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface NotificationsResponse {
  items: ServerNotification[];
  unread: number;
}

const auth = () => ({ headers: { Authorization: `Bearer ${getToken()}` } });

export const getNotifications = async (): Promise<NotificationsResponse> => {
  const { data } = await Axios.get(notificationsApiRoute, auth());
  return data?.data ?? { items: [], unread: 0 };
};

/** With no argument, marks everything read. */
export const markNotificationsRead = async (
  target?: { ids?: string[]; chatId?: string },
) => {
  const { data } = await Axios.patch(
    `${notificationsApiRoute}/read`,
    target ?? {},
    auth(),
  );
  return data;
};
