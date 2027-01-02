import { Bell, ArrowLeft } from "lucide-react";
import Link from "next/link";

import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth-guard";

import { Button } from "@/components/ui/button";
import { NotificationList } from "@/components/store/notification-list";

export default async function NotificationsPage() {
  const session = await requireRole("CUSTOMER");
  const userId = BigInt(session.user.id);

  const [notifications, unreadCount] = await Promise.all([
    prisma.notification.findMany({
      where: {
        userId,
      },
      orderBy: {
        createdAt: "desc",
      },
      take: 100,
      select: {
        id: true,
        title: true,
        message: true,
        type: true,
        referenceType: true,
        referenceId: true,
        readAt: true,
        createdAt: true,
      },
    }),
    prisma.notification.count({
      where: {
        userId,
        readAt: null,
      },
    }),
  ]);

  const serializedNotifications = notifications.map((notification) => ({
    id: notification.id.toString(),
    title: notification.title,
    message: notification.message,
    type: notification.type,
    referenceType: notification.referenceType,
    referenceId: notification.referenceId?.toString() ?? null,
    readAt: notification.readAt?.toISOString() ?? null,
    createdAt: notification.createdAt.toISOString(),
  }));

  return (
    <main className="mx-auto min-h-[calc(100vh-4rem)] w-full max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8">
        <Button
          nativeButton={false}
          render={<Link href="/account" />}
          variant="ghost"
          size="sm"
          className="-ml-3 mb-5"
        >
          <ArrowLeft className="size-4" />
          Kembali ke Akun
        </Button>

        <div className="flex items-start gap-3">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-muted">
            <Bell className="size-5" />
          </div>

          <div>
            <p className="text-xs font-semibold tracking-[0.2em] text-muted-foreground">
              CUSTOMER ACCOUNT
            </p>

            <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
              Notifikasi
            </h1>

            <p className="mt-2 text-sm text-muted-foreground">
              Informasi terbaru mengenai pesanan dan aktivitas akunmu.
            </p>
          </div>
        </div>
      </div>

      <NotificationList
        notifications={serializedNotifications}
        unreadCount={unreadCount}
      />

      {notifications.length === 100 && (
        <p className="mt-4 text-center text-xs text-muted-foreground">
          Menampilkan 100 notifikasi terbaru.
        </p>
      )}
    </main>
  );
}
