"use server";

import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";

export type ReviewActionResult = {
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
      role: { select: { name: true } },
    },
  });

  if (!user || user.status !== "ACTIVE" || user.role.name !== "CUSTOMER") {
    return null;
  }

  return userId;
}

export async function saveReviewAction(
  orderItemIdInput: string,
  ratingInput: number,
  commentInput: string,
): Promise<ReviewActionResult> {
  const userId = await getCustomerId();

  if (!userId) {
    return {
      success: false,
      message: "Silakan login menggunakan akun pelanggan terlebih dahulu.",
    };
  }

  if (
    typeof orderItemIdInput !== "string" ||
    !/^[1-9]\d*$/.test(orderItemIdInput)
  ) {
    return {
      success: false,
      message: "Item pesanan tidak valid.",
    };
  }

  if (
    typeof ratingInput !== "number" ||
    !Number.isInteger(ratingInput) ||
    ratingInput < 1 ||
    ratingInput > 5
  ) {
    return {
      success: false,
      message: "Rating harus berupa angka 1 sampai 5.",
    };
  }

  if (typeof commentInput !== "string") {
    return {
      success: false,
      message: "Komentar tidak valid.",
    };
  }

  const comment = commentInput.trim();

  if (comment.length > 1000) {
    return {
      success: false,
      message: "Komentar maksimal 1.000 karakter.",
    };
  }

  try {
    const orderItemId = BigInt(orderItemIdInput);

    const orderItem = await prisma.orderItem.findFirst({
      where: {
        id: orderItemId,
        order: {
          is: {
            userId,
            status: "DELIVERED",
            shipment: {
              is: {
                status: "DELIVERED",
              },
            },
          },
        },
      },
      select: {
        id: true,
        orderId: true,
        variant: {
          select: {
            productId: true,
            product: {
              select: {
                slug: true,
              },
            },
          },
        },
      },
    });

    if (!orderItem || !orderItem.variant) {
      return {
        success: false,
        message:
          "Produk ini belum memenuhi syarat untuk diberikan ulasan.",
      };
    }

    const productId = orderItem.variant.productId;
    const productSlug = orderItem.variant.product.slug;

    const existingReview = await prisma.review.findUnique({
      where: {
        userId_productId: {
          userId,
          productId,
        },
      },
      select: {
        id: true,
      },
    });

    if (existingReview) {
      await prisma.review.update({
        where: { id: existingReview.id },
        data: {
          rating: ratingInput,
          comment: comment || null,
        },
      });
    } else {
      await prisma.review.create({
        data: {
          userId,
          productId,
          orderItemId: orderItem.id,
          rating: ratingInput,
          comment: comment || null,
        },
      });
    }

    revalidatePath(`/account/orders/${orderItem.orderId.toString()}`);
    revalidatePath(`/products/${productSlug}`);

    return {
      success: true,
      message: existingReview
        ? "Ulasan berhasil diperbarui."
        : "Ulasan berhasil dikirim. Terima kasih atas penilaian Anda!",
    };
  } catch (error) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "P2002"
    ) {
      return {
        success: false,
        message:
          "Ulasan untuk produk ini sudah tersedia. Silakan muat ulang halaman.",
      };
    }

    console.error("Save review error:", error);

    return {
      success: false,
      message: "Terjadi kesalahan saat menyimpan ulasan.",
    };
  }
}
