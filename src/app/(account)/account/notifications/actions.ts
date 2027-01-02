"use server";

import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";

type NotificationActionResult = {
  success: boolean;
  message: string;
};

async function getCustomerId(): Promise<bigint | null> {
  const session = await auth();

  if (!session?.user?.id || !/^[1-9]\d*$/.test(session.user.id)) {
    return null;
  }

  const userId = BigInt(session.user.id);

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      status: true,
      role: {
        select: {
          name: true,
        },
      },
    },
  });

  if (!user || user.status !== "ACTIVE" || user.role.name !== "CUSTOMER") {
    return null;
  }

  return userId;
}

function parseNotificationId(input: string): bigint | null {
  if (typeof input !== "string" || !/^[1-9]\d*$/.test(input)) {
    return null;
  }

  return BigInt(input);
}

export async function markNotificationAsReadAction(
  notificationIdInput: string,
): Promise<NotificationActionResult> {
  const userId = await getCustomerId();

  if (!userId) {
    return {
      success: false,
      message: "Akses akun tidak valid. Silakan login kembali.",
    };
  }

  const notificationId = parseNotificationId(notificationIdInput);

  if (notificationId === null) {
    return {
      success: false,
      message: "Notifikasi tidak valid.",
    };
  }

  try {
    const result = await prisma.notification.updateMany({
      where: {
        id: notificationId,
        userId,
        readAt: null,
      },
      data: {
        readAt: new Date(),
      },
    });

    if (result.count === 0) {
      const notification = await prisma.notification.findFirst({
        where: {
          id: notificationId,
          userId,
        },
        select: {
          id: true,
        },
      });

      if (!notification) {
        return {
          success: false,
          message: "Notifikasi tidak ditemukan.",
        };
      }
    }

    revalidatePath("/account/notifications");

    return {
      success: true,
      message: "Notifikasi telah ditandai sudah dibaca.",
    };
  } catch (error) {
    console.error("Mark notification as read error:", error);

    return {
      success: false,
      message: "Gagal memperbarui notifikasi.",
    };
  }
}

export async function markAllNotificationsAsReadAction(): Promise<NotificationActionResult> {
  const userId = await getCustomerId();

  if (!userId) {
    return {
      success: false,
      message: "Akses akun tidak valid. Silakan login kembali.",
    };
  }

  try {
    await prisma.notification.updateMany({
      where: {
        userId,
        readAt: null,
      },
      data: {
        readAt: new Date(),
      },
    });

    revalidatePath("/account/notifications");

    return {
      success: true,
      message: "Semua notifikasi telah ditandai sudah dibaca.",
    };
  } catch (error) {
    console.error("Mark all notifications as read error:", error);

    return {
      success: false,
      message: "Gagal memperbarui semua notifikasi.",
    };
  }
}
