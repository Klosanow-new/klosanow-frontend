import { getToken } from "src/utils/constant";
import { AxiosInstance as Axios } from "../../utils/axios";

export type MatricMode = "off" | "optional" | "required";

export interface CourseTutor {
  _id?: string;
  name: string;
  photoURL?: string;
  bio?: string;
}

export interface CourseSummary {
  _id: string;
  code: string;
  title: string;
  description: string;
  coverUrl: string;
  coverSize?: number;
  matricNumber: MatricMode;
  joinCode?: string;
  joinOpen: boolean;
  lessonCount: number;
  studentCount?: number;
  tutor?: CourseTutor;
  enrolledAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CourseLesson {
  _id: string;
  title: string;
  about: string;
  thumbnailUrl: string;
  videoUrl: string;
  createdAt: string;
}

export interface Enrolment {
  _id: string;
  fullName: string;
  email: string;
  matricNumber: string;
  emailUpdates?: boolean;
  createdAt: string;
  student?: { _id: string; photoURL?: string; username?: string };
  /** Lessons this student has attended, and how many the course has. */
  attended?: number;
  lessonCount?: number;
}

export interface LessonProgress {
  percent: number;
  attended: boolean;
  lastPosition: number;
  lastViewedAt?: string;
}

export interface CourseDetail extends CourseSummary {
  role: "tutor" | "student";
  tutor: CourseTutor;
  enrolment: Enrolment | null;
  lessons: CourseLesson[];
  studentCount: number;
  /** The signed-in student's own progress, keyed by lesson id. */
  progress: Record<string, LessonProgress> | null;
  /** Quiz per lesson id: all quizzes for the tutor, published ones for students. */
  quizzes?: Record<
    string,
    {
      status: "draft" | "published";
      questionCount: number;
      best: { score: number; total: number; percent: number; passed: boolean } | null;
    }
  >;
}

export interface AttendanceStudent {
  _id: string;
  student: string;
  fullName: string;
  email: string;
  matricNumber: string;
  photoURL?: string;
  joinedAt: string;
}

export interface AttendanceRecord {
  lesson: string;
  student: string;
  percent: number;
  attended: boolean;
  attendedAt: string | null;
  sessions: number;
  firstViewedAt: string;
  lastViewedAt: string;
}

export interface AttendanceReport {
  threshold: number;
  lessons: { _id: string; title: string; thumbnailUrl?: string; createdAt: string }[];
  students: AttendanceStudent[];
  records: AttendanceRecord[];
}

export interface JoinPreview {
  _id: string;
  code: string;
  title: string;
  description: string;
  coverUrl: string;
  matricNumber: MatricMode;
  joinOpen: boolean;
  lessonCount: number;
  tutor: CourseTutor;
  viewer: { isTutor: boolean; enrolled: boolean } | null;
}

export interface CourseInput {
  code?: string;
  title?: string;
  description?: string;
  coverUrl?: string;
  coverSize?: number;
  matricNumber?: MatricMode;
  joinOpen?: boolean;
  resetJoinCode?: boolean;
}

const auth = () => ({ headers: { Authorization: `Bearer ${getToken()}` } });
const optionalAuth = () => {
  const token = getToken();
  return token ? { headers: { Authorization: `Bearer ${token}` } } : {};
};

export const COURSES_KEY = ["courses", "teaching"];
export const ENROLLED_KEY = ["courses", "enrolled"];
export const courseKey = (id: string) => ["courses", "detail", id];
export const studentsKey = (id: string) => ["courses", "students", id];
export const attendanceKey = (id: string) => ["courses", "attendance", id];

export const getMyCourses = async (): Promise<CourseSummary[]> =>
  (await Axios.get("courses", auth())).data?.data ?? [];

export const getEnrolledCourses = async (): Promise<CourseSummary[]> =>
  (await Axios.get("courses/enrolled", auth())).data?.data ?? [];

export const getCourse = async (id: string): Promise<CourseDetail> =>
  (await Axios.get(`courses/${id}`, auth())).data?.data;

export const createCourse = async (input: CourseInput): Promise<CourseSummary> =>
  (await Axios.post("courses", input, auth())).data?.data;

export const updateCourse = async (
  id: string,
  input: CourseInput,
): Promise<CourseSummary> =>
  (await Axios.put(`courses/${id}`, input, auth())).data?.data;

export const deleteCourse = async (id: string) =>
  (await Axios.delete(`courses/${id}`, auth())).data;

export const getCourseStudents = async (id: string): Promise<Enrolment[]> =>
  (await Axios.get(`courses/${id}/students`, auth())).data?.data ?? [];

export const removeCourseStudent = async (id: string, enrolmentId: string) =>
  (await Axios.delete(`courses/${id}/students/${enrolmentId}`, auth())).data;

export const getAttendance = async (id: string): Promise<AttendanceReport> =>
  (await Axios.get(`courses/${id}/attendance`, auth())).data?.data;

export const setCourseEmails = async (id: string, emailUpdates: boolean) =>
  (await Axios.patch(`courses/${id}/preferences`, { emailUpdates }, auth())).data?.data;

export const leaveCourse = async (id: string) =>
  (await Axios.delete(`courses/${id}/leave`, auth())).data;

export const getJoinPreview = async (joinCode: string): Promise<JoinPreview> =>
  (await Axios.get(`courses/join/${joinCode}`, optionalAuth())).data?.data;

export const joinCourse = async (
  joinCode: string,
  input: { fullName: string; email: string; matricNumber?: string },
): Promise<{ courseId: string }> =>
  (await Axios.post(`courses/join/${joinCode}`, input, auth())).data?.data;

export const moveLessonToCourse = async (lessonId: string, course: string | null) =>
  (await Axios.put(`lessons/${lessonId}`, { course }, auth())).data;

export const apiError = (error: any, fallback = "Something went wrong. Please try again.") =>
  error?.response?.data?.message || fallback;
