import { IconType } from "react-icons";
import {
  HiOutlineHome,
  HiOutlineBookOpen,
  HiOutlineChatBubbleLeftRight,
  HiOutlineBell,
  HiOutlineCog6Tooth,
  HiOutlineUserCircle,
  HiOutlineAcademicCap,
} from "react-icons/hi2";
import { STUDY_CHAT_ENABLED } from "src/data/features";
import {
  allLessonsPagePath,
  dashboardPagePath,
  studyChatPagePath,
  coursesPagePath,
} from "src/data/pageUrl";

export interface AppNavLink {
  label: string;
  href: string;
  icon: IconType;
  /** Extra path prefixes that should also highlight this link. */
  matches?: string[];
}

export const primaryNavLinks: AppNavLink[] = [
  { label: "Home", href: dashboardPagePath, icon: HiOutlineHome },
  {
    label: "Lessons",
    href: allLessonsPagePath,
    icon: HiOutlineBookOpen,
    matches: ["/lesson"],
  },
  {
    label: "Courses",
    href: coursesPagePath,
    icon: HiOutlineAcademicCap,
    matches: ["/join"],
  },
  ...(STUDY_CHAT_ENABLED
    ? [
        {
          label: "Study Chat",
          href: studyChatPagePath,
          icon: HiOutlineChatBubbleLeftRight,
        },
      ]
    : []),
  { label: "Notifications", href: "/notifications", icon: HiOutlineBell },
  {
    label: "Settings",
    href: "/settings",
    icon: HiOutlineCog6Tooth,
    matches: ["/info", "/free", "/basic", "/premium", "/credits"],
  },
];

export const mobileNavLinks: AppNavLink[] = [
  primaryNavLinks[0],
  primaryNavLinks[1],
  primaryNavLinks[2],
  {
    label: "Profile",
    href: "/settings",
    icon: HiOutlineUserCircle,
    matches: ["/info", "/free", "/basic", "/premium", "/credits", "/help"],
  },
];

/** Students only watch, take quizzes and ask questions: no lesson-making pages. */
export const navLinksFor = (accountType: "tutor" | "student"): AppNavLink[] =>
  accountType === "student"
    ? primaryNavLinks
        .filter((l) => l.href !== allLessonsPagePath)
        .map((l) => (l.href === coursesPagePath ? { ...l, label: "My courses" } : l))
    : primaryNavLinks;

export const mobileNavLinksFor = (accountType: "tutor" | "student"): AppNavLink[] =>
  accountType === "student"
    ? [
        primaryNavLinks[0],
        { ...primaryNavLinks[2], label: "Courses" },
        { label: "Alerts", href: "/notifications", icon: HiOutlineBell },
        mobileNavLinks[3],
      ]
    : mobileNavLinks;

export const isNavLinkActive = (link: AppNavLink, pathname: string) => {
  const path = pathname.toLowerCase();
  const prefixes = [link.href, ...(link.matches || [])].map((p) =>
    p.toLowerCase()
  );
  return prefixes.some((p) => path === p || path.startsWith(`${p}/`));
};
