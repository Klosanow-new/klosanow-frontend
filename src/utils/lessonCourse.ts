/**
 * The course a new lesson is being made for, carried from the course page's
 * "New lesson" button (?course=<id>) through the create-lesson steps.
 */
const KEY = "lesson_course";

export const setLessonCourse = (id: string | null) =>
  id ? sessionStorage.setItem(KEY, id) : sessionStorage.removeItem(KEY);

export const getLessonCourse = () => sessionStorage.getItem(KEY) || "";
