import { getToken } from "src/utils/constant";
import { AxiosInstance as Axios } from "../../utils/axios";

const auth = () => ({ headers: { Authorization: `Bearer ${getToken()}` } });

export interface QaPerson {
  _id: string;
  name: string;
  photoURL?: string;
  isTutor: boolean;
}

export interface QaReply {
  _id: string;
  body: string;
  createdAt: string;
  editedAt: string | null;
  isTutor: boolean;
  author: QaPerson;
  mine: boolean;
}

export interface QaQuestion {
  _id: string;
  lesson: string;
  lessonTitle: string;
  body: string;
  videoTime: number | null;
  createdAt: string;
  editedAt: string | null;
  lastActivityAt: string;
  answered: boolean;
  author: QaPerson;
  mine: boolean;
  upvotes: number;
  upvoted: boolean;
  replies: QaReply[];
  canModerate: boolean;
}

export const lessonQaKey = (lessonId: string) => ["qa", "lesson", lessonId];
export const courseQaKey = (courseId: string, filter: string) => ["qa", "course", courseId, filter];

export const getLessonQuestions = async (
  lessonId: string,
  sort: "top" | "new",
): Promise<{ isTutor: boolean; items: QaQuestion[] }> =>
  (await Axios.get(`qa/lesson/${lessonId}?sort=${sort}`, auth())).data?.data;

export const getCourseQuestions = async (
  courseId: string,
  filter: "all" | "unanswered" | "mine",
): Promise<{ isTutor: boolean; unanswered: number; total: number; items: QaQuestion[] }> =>
  (await Axios.get(`qa/course/${courseId}?filter=${filter}`, auth())).data?.data;

export const askQuestion = async (lessonId: string, body: string, videoTime: number | null): Promise<QaQuestion> =>
  (await Axios.post(`qa/lesson/${lessonId}`, { body, videoTime }, auth())).data?.data;

export const editQuestion = async (id: string, body: string): Promise<QaQuestion> =>
  (await Axios.patch(`qa/${id}`, { body }, auth())).data?.data;

export const deleteQuestion = async (id: string) => (await Axios.delete(`qa/${id}`, auth())).data;

export const toggleUpvote = async (id: string): Promise<QaQuestion> =>
  (await Axios.post(`qa/${id}/upvote`, {}, auth())).data?.data;

export const markAnswered = async (id: string, answered: boolean): Promise<QaQuestion> =>
  (await Axios.post(`qa/${id}/answered`, { answered }, auth())).data?.data;

export const addReply = async (id: string, body: string): Promise<QaQuestion> =>
  (await Axios.post(`qa/${id}/replies`, { body }, auth())).data?.data;

export const editReply = async (id: string, replyId: string, body: string): Promise<QaQuestion> =>
  (await Axios.patch(`qa/${id}/replies/${replyId}`, { body }, auth())).data?.data;

export const deleteReply = async (id: string, replyId: string): Promise<QaQuestion> =>
  (await Axios.delete(`qa/${id}/replies/${replyId}`, auth())).data?.data;

export const formatVideoTime = (s: number) => {
  const t = Math.max(0, Math.floor(s));
  const h = Math.floor(t / 3600);
  const m = Math.floor((t % 3600) / 60);
  const sec = String(t % 60).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${sec}` : `${m}:${sec}`;
};
