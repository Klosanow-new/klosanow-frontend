/**
 * Study Chat is paused. It stays in the code and runs in local development,
 * but production hides it unless VITE_STUDY_CHAT=on is set at build time.
 */
export const STUDY_CHAT_ENABLED =
  import.meta.env.DEV || import.meta.env.VITE_STUDY_CHAT === "on";
