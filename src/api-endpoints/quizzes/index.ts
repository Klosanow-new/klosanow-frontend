import { getToken } from "src/utils/constant";
import { AxiosInstance as Axios } from "../../utils/axios";

export interface QuizSettings {
  /** 0 = unlimited. */
  attemptsAllowed: number;
  passMark: number;
  showAnswers: boolean;
  requireWatch: boolean;
  shuffle: boolean;
}

export interface QuizQuestion {
  _id?: string;
  text: string;
  options: string[];
  answer: number;
  explanation: string;
}

export interface Quiz {
  _id: string;
  lesson: string;
  course: string | null;
  status: "draft" | "published";
  questions: QuizQuestion[];
  settings: QuizSettings;
  source: { slides: boolean; notes: boolean; file: string; model: string };
  publishedAt: string | null;
  updatedAt: string;
}

export interface TutorQuizView {
  role: "tutor";
  lesson: { _id: string; title: string; course: string | null };
  quiz: Quiz | null;
  attemptCount: number;
  hasSlides: boolean;
}

export interface AttemptSummary {
  _id: string;
  attemptNumber: number;
  score: number;
  total: number;
  percent: number;
  passed: boolean;
  submittedAt: string;
}

export interface ReviewItem {
  _id: string;
  text: string;
  options: string[];
  answer: number;
  explanation: string;
  choice: number;
  correct: boolean;
}

export interface StudentQuizView {
  role: "student";
  lesson: { _id: string; title: string; course: string | null };
  quiz: {
    _id: string;
    questionCount: number;
    settings: QuizSettings;
    questions: { _id: string; text: string; options: { i: number; text: string }[] }[];
  };
  attempts: AttemptSummary[];
  attemptsLeft: number | null;
  canStart: boolean;
  watched: boolean;
  watchedPercent: number;
  lastReview: ReviewItem[] | null;
}

export interface SubmitResult {
  attempt: AttemptSummary;
  attemptsLeft: number | null;
  passMark: number;
  review: ReviewItem[] | null;
}

export interface CourseResults {
  quizzes: {
    _id: string;
    lesson: string;
    lessonTitle: string;
    lessonNumber: number;
    status: "draft" | "published";
    passMark: number;
    attemptsAllowed: number;
    questions: {
      _id: string;
      text: string;
      options: string[];
      answer: number;
      answered: number;
      correct: number;
      picks: number[];
    }[];
  }[];
  students: {
    _id: string;
    student: string;
    fullName: string;
    email: string;
    matricNumber: string;
    photoURL?: string;
  }[];
  attempts: {
    quiz: string;
    student: string;
    attemptNumber: number;
    score: number;
    total: number;
    percent: number;
    passed: boolean;
    submittedAt: string;
  }[];
}

const auth = () => ({ headers: { Authorization: `Bearer ${getToken()}` } });

export const quizKey = (lessonId: string) => ["quiz", lessonId];
export const resultsKey = (courseId: string) => ["courses", "results", courseId];

export const getLessonQuiz = async (lessonId: string): Promise<TutorQuizView | StudentQuizView> =>
  (await Axios.get(`quizzes/lesson/${lessonId}`, auth())).data?.data;

export const generateQuiz = async (
  lessonId: string,
  input: { notes: string; file: File | null; count: number; difficulty: string; useSlides: boolean },
): Promise<Quiz> => {
  const form = new FormData();
  form.append("notes", input.notes);
  form.append("count", String(input.count));
  form.append("difficulty", input.difficulty);
  form.append("useSlides", String(input.useSlides));
  if (input.file) form.append("document", input.file);
  const { data } = await Axios.post(`quizzes/lesson/${lessonId}/generate`, form, {
    headers: { ...auth().headers, "Content-Type": "multipart/form-data" },
    timeout: 3 * 60 * 1000,
  });
  return data?.data;
};

export const saveQuiz = async (
  lessonId: string,
  input: { questions?: QuizQuestion[]; settings?: Partial<QuizSettings> },
): Promise<Quiz> => (await Axios.put(`quizzes/lesson/${lessonId}`, input, auth())).data?.data;

export const publishQuiz = async (lessonId: string, publish: boolean): Promise<Quiz> =>
  (await Axios.post(`quizzes/lesson/${lessonId}/publish`, { publish }, auth())).data?.data;

export const deleteQuiz = async (lessonId: string, resultsOnly = false) =>
  (await Axios.delete(`quizzes/lesson/${lessonId}${resultsOnly ? "?resultsOnly=true" : ""}`, auth())).data;

export const submitQuiz = async (
  lessonId: string,
  answers: Record<string, number>,
  startedAt: string,
): Promise<SubmitResult> =>
  (await Axios.post(`quizzes/lesson/${lessonId}/attempts`, { answers, startedAt }, auth())).data?.data;

export const getCourseResults = async (courseId: string): Promise<CourseResults> =>
  (await Axios.get(`quizzes/course/${courseId}/results`, auth())).data?.data;
