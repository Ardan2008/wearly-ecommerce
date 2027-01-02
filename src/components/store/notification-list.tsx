"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { Bell, CheckCheck } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { id } from "date-fns/locale";

import {
  markAllNotificationsAsReadAction,
  markNotificationAsReadAction,
} from "@/app/(account)/account/notifications/actions";

import { Button } from "@/components/ui/button";

type NotificationItem = {
  id: string;
  title: string;
  message: string;
  type: string;
  referenceType: string | null;
  referenceId: string | null;
  readAt: string | null;
  createdAt: string;
};

type NotificationListProps = {
  notifications: NotificationItem[];
  unreadCount: number;
};

export function NotificationList({
  notifications,
  unreadCount,
}: NotificationListProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  function handleNotificationClick(notification: NotificationItem) {
    startTransition(async () => {
      if (!notification.readAt) {
        const result = await markNotificationAsReadAction(notification.id);

        if (!result.success) {
          return;
        }
      }

      const href =
        notification.referenceType === "ORDER" && notification.referenceId
          ? `/account/orders/${notification.referenceId}`
          : "/account/notifications";

      router.push(href);
      router.refresh();
    });
  }

  function handleMarkAllAsRead() {
    startTransition(async () => {
      const result = await markAllNotificationsAsReadAction();

      if (result.success) {
        router.refresh();
      }
    });
  }

  return (
    <div className="space-y-4">
      {unreadCount > 0 && (
        <div className="flex flex-col gap-3 rounded-xl border bg-card p-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-medium">
              {unreadCount} notifikasi belum dibaca
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Tandai semua notifikasi sebagai sudah dibaca.
            </p>
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isPending}
            onClick={handleMarkAllAsRead}
          >
            <CheckCheck className="size-4" />
            Tandai semua dibaca
          </Button>
        </div>
      )}

      {notifications.length === 0 ? (
        <div className="rounded-xl border border-dashed px-5 py-16 text-center">
          <Bell className="mx-auto size-10 text-muted-foreground" />
          <h2 className="mt-4 font-semibold">Belum ada notifikasi</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Informasi aktivitas pesanan dan akunmu akan muncul di sini.
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border">
          {notifications.map((notification, index) => (
            <button
              key={notification.id}
              type="button"
              disabled={isPending}
              onClick={() => handleNotificationClick(notification)}
              className={`flex w-full items-start gap-3 p-4 text-left transition-colors hover:bg-muted/50 disabled:cursor-wait ${
                index > 0 ? "border-t" : ""
              } ${notification.readAt ? "" : "bg-muted/30"}`}
            >
              <span
                className={`mt-2 size-2 shrink-0 rounded-full ${
                  notification.readAt
                    ? "bg-transparent"
                    : "bg-foreground"
                }`}
              />

              <div className="min-w-0 flex-1">
                <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-sm font-semibold">
                    {notification.title}
                  </p>

                  {!notification.readAt && (
                    <span className="w-fit rounded-full bg-foreground px-2 py-0.5 text-[10px] font-medium text-background">
                      Baru
                    </span>
                  )}
                </div>

                <p className="mt-1 text-sm leading-6 text-muted-foreground">
                  {notification.message}
                </p>

                <p className="mt-2 text-xs text-muted-foreground">
                  {formatDistanceToNow(new Date(notification.createdAt), {
                    addSuffix: true,
                    locale: id,
                  })}
                </p>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
