"use client";

import { useRouter } from "next/navigation";
import { Bell } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { id } from "date-fns/locale";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

import { markNotificationAsReadAction } from "@/app/(account)/account/notifications/actions";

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

type NotificationBellProps = {
  unreadCount: number;
  notifications: NotificationItem[];
};

export function NotificationBell({
  unreadCount,
  notifications,
}: NotificationBellProps) {
  const router = useRouter();

  async function handleNotificationClick(notification: NotificationItem) {
    if (!notification.readAt) {
      const result = await markNotificationAsReadAction(notification.id);

      if (!result.success) {
        return;
      }
    }

    let href = "/account/notifications";

    if (
      notification.referenceType === "ORDER" &&
      notification.referenceId
    ) {
      href = `/account/orders/${notification.referenceId}`;
    }

    router.push(href);
    router.refresh();
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className="relative flex size-9 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        aria-label={`Notifikasi, ${unreadCount} belum dibaca`}
      >
        <Bell className="size-5" />

        {unreadCount > 0 && (
          <span className="absolute -right-1 -top-1 flex min-w-5 items-center justify-center rounded-full bg-foreground px-1 text-[10px] font-semibold text-background">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" className="w-80">
        <div className="flex items-center justify-between px-2 py-2">
          <span className="text-sm font-semibold">Notifikasi</span>
          {unreadCount > 0 && (
            <span className="text-xs font-normal text-muted-foreground">
              {unreadCount} belum dibaca
            </span>
          )}
        </div>

        <DropdownMenuSeparator />

        {notifications.length === 0 ? (
          <div className="px-3 py-8 text-center">
            <Bell className="mx-auto mb-2 size-7 text-muted-foreground" />
            <p className="text-sm font-medium">Belum ada notifikasi</p>
            <p className="mt-1 text-xs text-muted-foreground">
              Notifikasi aktivitas akunmu akan muncul di sini.
            </p>
          </div>
        ) : (
          notifications.map((notification) => (
            <DropdownMenuItem
              key={notification.id}
              onClick={() => void handleNotificationClick(notification)}
              className="flex w-full cursor-pointer items-start gap-2.5 px-2 py-3"
            >
              <span
                className={`mt-1.5 size-2 shrink-0 rounded-full ${
                  notification.readAt
                    ? "bg-transparent"
                    : "bg-foreground"
                }`}
              />

              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium">
                  {notification.title}
                </p>

                <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">
                  {notification.message}
                </p>

                <p className="mt-1.5 text-[11px] text-muted-foreground">
                  {formatDistanceToNow(new Date(notification.createdAt), {
                    addSuffix: true,
                    locale: id,
                  })}
                </p>
              </div>
            </DropdownMenuItem>
          ))
        )}

        <DropdownMenuSeparator />

        <DropdownMenuItem
          render={<a href="/account/notifications" />}
          className="justify-center py-2 font-medium"
        >
          Lihat semua notifikasi
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
