import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import { AnimatePresence } from "framer-motion";
import { Toaster } from "react-hot-toast";
import { DashboardLayout } from "./components";
import {
  Dashboard,
  StudyChat,
  CreateLesson,
  Settings,
  SignUp,
  SignIn,
  ForgotPassword,
  ResetPassword,
  MailUs,
  Help,
  NotificationSettings,
  Notifications,
  Onboarding,
  FreeStorageView,
  BasicStorageView,
  PremiumStorageView,
  Error,
  AccountInfo,
  VerifyOtp,
  VerifySplash,
  ResetSplash,
  WatchLesson,
} from "./pages";
import ProtectedRoute from "./utils/ProtectedRoute";
import SlideGallery from "./pages/CreateLesson/slides/gallery/SlideGallery";
import {
  createLessonPagePath,
  dashboardPageSlug,
  studyChatPagePath,
  slideGalleryPageSlug,
  watchLessonPagePath,
} from "./data/pageUrl";
import useChatWebSocket from "./hooks/useChatWebSocket";
import { useEffect, useCallback, lazy } from "react";
import { STUDY_CHAT_ENABLED } from "./data/features";
import { coursesPagePath } from "./data/pageUrl";

const Credits = lazy(() => import("./pages/Credits/Credits"));
const CoursesHome = lazy(() => import("./pages/Courses/CoursesHome"));
const CourseFormPage = lazy(() => import("./pages/Courses/CourseFormPage"));
const CourseDetailPage = lazy(() => import("./pages/Courses/CourseDetailPage"));
const JoinCoursePage = lazy(() => import("./pages/Courses/JoinCoursePage"));
const QuizBuilderPage = lazy(() => import("./pages/Quiz/QuizBuilderPage"));
const TakeQuizPage = lazy(() => import("./pages/Quiz/TakeQuizPage"));
import { useNavigate } from "react-router-dom";
import { useStoreDispatch, useStoreSelector } from "./redux/hooks";
import { fetchChats, fetchStudyChats } from "./api-endpoints/studyChat";
import {
  clearIncompleteStorageFile,
  getStorageItem,
  removeStorageItem,
} from "./utils/generics";
import { InviteLink } from "./pages/StudyChat/flyouts";
import { CHAT_CONTACT_KEY } from "./data/constants";
import { useToast, Box, Avatar, Text } from "@chakra-ui/react";
import { useQueryClient } from "@tanstack/react-query";
import {
  getNotifications,
  markNotificationsRead,
  NotificationsResponse,
} from "./api-endpoints/notifications/inbox";
import { NOTIFICATIONS_QUERY_KEY } from "./hooks/useLiveNotifications";
import {
  notificationAction,
  notificationLink,
  courseNoticeTitle,
  senderName,
} from "./utils/notificationText";
import { getOpenChatId } from "./utils/openChat";
import { getSingleUser } from "./api-endpoints/user/user.api";
import { TutorOnlyRoute } from "./utils/accountType";
import { updateUserData } from "./redux/reducers/userReducer";
import { markChatUnread } from "./utils/unreadChats";
import { parseReplyMessage } from "./pages/StudyChat/reply";

function App() {
  const location = useLocation();
  const navigate = useNavigate();
  const dispatch = useStoreDispatch();
  const user = useStoreSelector((state) => state.user);
  const { onNewMessage, onNotificationNudge, isConnected } = useChatWebSocket();
  const storageContact = getStorageItem(CHAT_CONTACT_KEY);
  const toast = useToast();
  const queryClient = useQueryClient();

  const playChime = useCallback(() => {
    try {
      const AudioContextClass =
        window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioContextClass) return;
      const audioCtx = new AudioContextClass();
      const oscillator = audioCtx.createOscillator();
      const gainNode = audioCtx.createGain();

      oscillator.connect(gainNode);
      gainNode.connect(audioCtx.destination);

      oscillator.type = "sine";
      oscillator.frequency.setValueAtTime(587.33, audioCtx.currentTime); // D5
      gainNode.gain.setValueAtTime(0.08, audioCtx.currentTime);
      oscillator.start();

      oscillator.frequency.setValueAtTime(880, audioCtx.currentTime + 0.1); // A5
      gainNode.gain.exponentialRampToValueAtTime(
        0.001,
        audioCtx.currentTime + 0.4,
      );
      oscillator.stop(audioCtx.currentTime + 0.4);
    } catch (err) {
      console.error("Audio chime failed:", err);
    }
  }, []);

  const fetchUser = useCallback(async () => {
    const userId = user.data?._id;
    const token = user.token;
    if (userId && token) {
      try {
        const response = await getSingleUser(userId, token);
        dispatch(updateUserData(response as any));
      } catch (err) {
        console.error("Error updating user details:", err);
      }
    }
  }, [user.data?._id, user.token, dispatch]);

  useEffect(() => {
    if (user.isAuth && user.token) {
      fetchUser();
    }
  }, [user.isAuth, user.token, fetchUser]);

  // A page-drawn system notification, used when this tab is open but hidden
  // (the server skips the push then, because the user still counts as online).
  const showBackgroundNotification = useCallback(
    async (title: string, body: string, chatId: string, url: string) => {
      if (!("serviceWorker" in navigator)) return false;
      if (
        typeof Notification === "undefined" ||
        Notification.permission !== "granted"
      ) {
        return false;
      }

      try {
        const registration = await navigator.serviceWorker.getRegistration();
        if (!registration) return false;

        // Same tag as the server push for this chat, so they never stack.
        const tag = `chat-${chatId}`;
        await registration.showNotification(title, {
          body,
          icon: "/icon-192.png",
          badge: "/icon-192.png",
          tag,
          renotify: true,
          data: { url },
        } as NotificationOptions);
        return true;
      } catch (err) {
        console.error("Background notification failed:", err);
        return false;
      }
    },
    [],
  );

  useEffect(() => {
    // No chat alerts while Study Chat is paused.
    if (!isConnected || !STUDY_CHAT_ENABLED) return;

    return onNewMessage((payload: any) => {
      // The event carries the conversation's message list; the newest is last.
      const list = Array.isArray(payload?.data) ? payload.data : [payload];
      const latest = list[list.length - 1];
      if (!latest) return;

      const senderId = String(latest.sender?._id ?? latest.sender ?? "");
      if (senderId && senderId === user.data?._id) return;

      const chatId = String(latest.chatId ?? latest.studyChatId ?? "");
      if (!chatId) return;

      markChatUnread(chatId);
      dispatch(fetchChats());
      dispatch(fetchStudyChats());

      const alertUser = async () => {
        // Already reading this conversation: nothing to announce.
        if (chatId === getOpenChatId() && !document.hidden) {
          markNotificationsRead({ chatId })
            .catch(() => undefined)
            .finally(() =>
              queryClient.invalidateQueries(NOTIFICATIONS_QUERY_KEY),
            );
          return;
        }

        let fresh: NotificationsResponse | undefined;
        try {
          fresh = await queryClient.fetchQuery({
            queryKey: NOTIFICATIONS_QUERY_KEY,
            queryFn: getNotifications,
          });
        } catch {
          fresh = undefined;
        }

        const n = fresh?.items.find((item) => item.chatId === chatId);
        const fallbackName = [latest.sender?.firstName, latest.sender?.lastName]
          .filter(Boolean)
          .join(" ");
        const name = n ? senderName(n) : fallbackName || "Someone";
        const action = n ? notificationAction(n) : "sent you a message";
        const preview =
          n?.preview ?? parseReplyMessage(String(latest.text ?? "")).text;
        const url = n ? notificationLink(n) : `/study-chat?chat=${chatId}`;
        const isGroup = n?.chatType === "studychat";

        const open = () => {
          markNotificationsRead({ chatId })
            .catch(() => undefined)
            .finally(() =>
              queryClient.invalidateQueries(NOTIFICATIONS_QUERY_KEY),
            );
          navigate(url);
          toast.closeAll();
        };

        if (
          document.hidden &&
          (await showBackgroundNotification(
            isGroup && n?.chatTitle ? n.chatTitle : name,
            `${isGroup ? `${name} ` : ""}${
              isGroup ? action : action.charAt(0).toUpperCase() + action.slice(1)
            }${preview ? `: ${preview}` : ""}`,
            chatId,
            url,
          ))
        ) {
          return;
        }

        playChime();

        toast({
          position: "top-right",
          duration: 6000,
          isClosable: true,
          render: ({ onClose }) => (
            <Box
              as="button"
              type="button"
              onClick={() => {
                onClose();
                open();
              }}
              textAlign="left"
              w="340px"
              maxW="calc(100vw - 32px)"
              bg="white"
              borderRadius="xl"
              boxShadow="lg"
              border="1px solid"
              borderColor="ink.100"
              p="3"
              display="flex"
              gap="3"
              alignItems="center"
              _hover={{ bg: "ink.50" }}
            >
              <Avatar
                size="sm"
                name={name}
                src={n?.sender?.photoURL}
                bg="brand.500"
                color="white"
              />
              <Box minW="0" flex="1">
                <Text fontSize="sm" color="ink.900" noOfLines={2}>
                  <Text as="span" fontWeight={700}>
                    {name}
                  </Text>{" "}
                  {action}
                </Text>
                {preview ? (
                  <Text fontSize="sm" color="ink.500" noOfLines={1}>
                    {preview}
                  </Text>
                ) : null}
              </Box>
            </Box>
          ),
        });
      };

      alertUser();
    });
  }, [
    isConnected,
    dispatch,
    user.data?._id,
    queryClient,
    toast,
    playChime,
    navigate,
    showBackgroundNotification,
  ]);

  // New course lessons: refresh the bell and courses, and show a toast.
  useEffect(() => {
    if (!isConnected) return;
    const off = onNotificationNudge(async (payload) => {
      queryClient.invalidateQueries(["courses"]);
      queryClient.invalidateQueries(["qa"]);
      let fresh: NotificationsResponse | undefined;
      try {
        fresh = await queryClient.fetchQuery({
          queryKey: NOTIFICATIONS_QUERY_KEY,
          queryFn: getNotifications,
        });
      } catch {
        return;
      }
      const n = fresh?.items.find(
        (item) => item.chatType === "course" && item.chatId === payload?.id,
      );
      if (!n || n.isRead) return;
      const name = senderName(n);
      const url = notificationLink(n);
      const open = () => {
        markNotificationsRead({ chatId: n.chatId })
          .catch(() => undefined)
          .finally(() => queryClient.invalidateQueries(NOTIFICATIONS_QUERY_KEY));
        navigate(url);
        toast.closeAll();
      };

      if (
        document.hidden &&
        (await showBackgroundNotification(
          courseNoticeTitle(n),
          n.kind === "course_lesson" ? `${name} posted “${n.preview ?? ""}”` : `${name}: ${n.preview ?? ""}`,
          n.chatId,
          url,
        ))
      ) {
        return;
      }

      playChime();
      toast({
        position: "top-right",
        duration: 8000,
        isClosable: true,
        render: ({ onClose }) => (
          <Box
            as="button"
            type="button"
            onClick={() => {
              onClose();
              open();
            }}
            textAlign="left"
            w="340px"
            maxW="calc(100vw - 32px)"
            bg="white"
            borderRadius="xl"
            boxShadow="lg"
            border="1px solid"
            borderColor="ink.100"
            p="3"
            display="flex"
            gap="3"
            alignItems="center"
            _hover={{ bg: "ink.50" }}
          >
            <Avatar size="sm" name={name} src={n.sender?.photoURL} bg="brand.500" color="white" />
            <Box minW="0" flex="1">
              <Text fontSize="xs" color="brand.600" fontWeight={700} noOfLines={1}>
                {courseNoticeTitle(n)}
              </Text>
              <Text fontSize="sm" color="ink.900" fontWeight={600} noOfLines={2}>
                {n.preview}
              </Text>
              <Text fontSize="xs" color="ink.500" noOfLines={1}>
                from {name}
              </Text>
            </Box>
          </Box>
        ),
      });
    });
    return () => {
      off();
    };
    // onNotificationNudge is rebuilt every render; the socket itself is shared.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    isConnected,
    queryClient,
    toast,
    playChime,
    navigate,
    showBackgroundNotification,
  ]);

  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;

    const handleMessage = (event: MessageEvent) => {
      if (event.data?.type === "NAVIGATE" && event.data.url) {
        navigate(event.data.url);
      }
    };

    navigator.serviceWorker.addEventListener("message", handleMessage);
    return () =>
      navigator.serviceWorker.removeEventListener("message", handleMessage);
  }, [navigate]);

  useEffect(() => {
    if (!storageContact) return;
    const timeout = setTimeout(() => {
      removeStorageItem(CHAT_CONTACT_KEY);
    }, 30000);

    return () => clearTimeout(timeout);
  }, [storageContact]);

  useEffect(() => {
    const timeout = setTimeout(() => {
      clearIncompleteStorageFile("chat-audio", (errMsg) => {
        toast({
          title: "Unable to delete file",
          description: errMsg || "Failed to delete",
        });
      });

      clearIncompleteStorageFile("chat-file", (errMsg) => {
        toast({
          title: "Unable to delete file",
          description: errMsg || "Failed to delete",
        });
      });

      clearIncompleteStorageFile("study_chat", (errMsg) => {
        toast({
          title: "Unable to delete file",
          description: errMsg || "Failed to delete",
        });
      });
    }, 60000);

    return () => clearTimeout(timeout);
  }, []);

  return (
    <>
      <AnimatePresence mode="wait">
        <Routes location={location} key={location.pathname}>
          <Route path="/" element={<Onboarding />} />
          <Route path="/sign-up" element={<SignUp />} />
          <Route path="/please-verify" element={<VerifySplash />} />
          <Route path="/auth/verify-otp/:token" element={<VerifyOtp />} />
          <Route path="/sign-in" element={<SignIn />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/reset-verify" element={<ResetSplash />} />

          <Route path="/auth/reset-otp/:token" element={<ResetPassword />} />
          {/* Course join links open before sign-up, so they sit outside the guard. */}
          <Route path="/join/:code" element={<JoinCoursePage />} />
          {import.meta.env.DEV ? (
            <Route path={slideGalleryPageSlug} element={<SlideGallery />} />
          ) : null}
          <Route element={<ProtectedRoute />}>
            <Route element={<DashboardLayout />}>
              {/* dashboard routes */}
              <Route path={dashboardPageSlug} index element={<Dashboard />} />
              <Route element={<TutorOnlyRoute />}>
                <Route
                  path={`${createLessonPagePath}/*`}
                  index
                  element={<CreateLesson />}
                />
                <Route path="/courses/new" element={<CourseFormPage />} />
                <Route path="/credits" element={<Credits />} />
                <Route path="/free" element={<FreeStorageView />} />
                <Route path="/basic" element={<BasicStorageView />} />
                <Route path="/premium" element={<PremiumStorageView />} />
              </Route>

              <Route
                path={`${studyChatPagePath}/*`}
                element={
                  STUDY_CHAT_ENABLED ? (
                    <StudyChat />
                  ) : (
                    <Navigate to={coursesPagePath} replace />
                  )
                }
              />

              <Route path="/courses" element={<CoursesHome />} />
              <Route path="/courses/:id" element={<CourseDetailPage />} />
              <Route path="/courses/:id/edit" element={<CourseFormPage />} />
              <Route path="/courses/:id/lessons/:lessonId/quiz" element={<QuizBuilderPage />} />
              <Route path={`${watchLessonPagePath}/:lessonId/quiz`} element={<TakeQuizPage />} />

              {/* Shared lesson links land here */}
              <Route
                path={`${watchLessonPagePath}/:lessonId`}
                element={<WatchLesson />}
              />


              <Route path="/invite" element={<InviteLink />} />
              <Route path="/notifications" element={<Notifications />} />
              <Route
                path="/settings/notifications"
                element={<NotificationSettings />}
              />
              <Route path="/help" element={<Help />} />

              <Route path="/info" element={<AccountInfo />} />

              <Route path="/help/mail" element={<MailUs />} />
              <Route path="/settings" element={<Settings />} />
            </Route>
          </Route>
          <Route path="*" element={<Error />} />
        </Routes>
      </AnimatePresence>

      <Toaster position="top-right" reverseOrder={false} />
    </>
  );
}

export default App;
