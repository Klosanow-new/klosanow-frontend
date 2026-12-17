import { useCallback, useMemo } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { formatDistanceToNow } from "date-fns";
import { useNavigate } from "react-router-dom";
import { useStoreSelector } from "src/redux/hooks";
import { NotificationItemProps } from "src/types";
import {
  getNotifications,
  markNotificationsRead,
  NotificationsResponse,
} from "src/api-endpoints/notifications/inbox";
import {
  notificationAction,
  notificationLink,
  senderName,
} from "src/utils/notificationText";

export const NOTIFICATIONS_QUERY_KEY = ["notifications"];

const timeAgo = (iso?: string) => {
  if (!iso) return "";
  const date = new Date(iso);
  return isNaN(date.getTime()) ? "" : `${formatDistanceToNow(date)} ago`;
};

/** Server-saved notifications for the signed-in user, kept fresh. */
export default function useLiveNotifications() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const isAuth = !!useStoreSelector((state) => state.user?.data?._id);

  const { data } = useQuery({
    queryKey: NOTIFICATIONS_QUERY_KEY,
    queryFn: getNotifications,
    enabled: isAuth,
    // New-message events refetch at once; this only catches anything missed.
    refetchInterval: 60_000,
    refetchOnWindowFocus: true,
    staleTime: 10_000,
  });

  const setRead = useCallback(
    (match: (n: { _id: string; chatId: string }) => boolean) =>
      queryClient.setQueryData<NotificationsResponse>(
        NOTIFICATIONS_QUERY_KEY,
        (prev) => {
          if (!prev) return prev;
          let cleared = 0;
          const items = prev.items.map((n) => {
            if (n.isRead || !match(n)) return n;
            cleared += 1;
            return { ...n, isRead: true };
          });
          return { items, unread: Math.max(0, prev.unread - cleared) };
        },
      ),
    [queryClient],
  );

  const markAllRead = useCallback(async () => {
    setRead(() => true);
    try {
      await markNotificationsRead();
    } finally {
      queryClient.invalidateQueries(NOTIFICATIONS_QUERY_KEY);
    }
  }, [queryClient, setRead]);

  const markChatRead = useCallback(
    async (chatId: string) => {
      setRead((n) => n.chatId === chatId);
      try {
        await markNotificationsRead({ chatId });
      } catch {
        queryClient.invalidateQueries(NOTIFICATIONS_QUERY_KEY);
      }
    },
    [queryClient, setRead],
  );

  const notifications: NotificationItemProps[] = useMemo(
    () =>
      (data?.items ?? []).map((n) => {
        const link = notificationLink(n);
        return {
          id: n._id,
          name: senderName(n),
          action: notificationAction(n),
          preview: n.preview || "",
          time: timeAgo(n.updatedAt || n.createdAt),
          backgroundImageUrl: n.sender?.photoURL || "/icon-192.png",
          isRead: n.isRead,
          link,
          onOpen: () => {
            setRead((item) => item.chatId === n.chatId);
            markNotificationsRead({ chatId: n.chatId }).catch(() => undefined);
            navigate(link);
          },
        };
      }),
    [data, navigate, setRead],
  );

  return {
    notifications,
    unreadCount: data?.unread ?? 0,
    length: notifications.length,
    markAllRead,
    markChatRead,
  };
}
