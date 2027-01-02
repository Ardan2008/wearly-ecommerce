"use server";

import { revalidatePath } from "next/cache";

import { requireAnyRole } from "@/lib/auth-guard";
import { prisma } from "@/lib/prisma";

type ReviewStatus = "PUBLISHED" | "HIDDEN";

type ReviewActionResult = {
  success: boolean;
  error?: string;
};

export async function setReviewStatusAction(
  reviewIdInput: string,
  targetStatus: ReviewStatus,
): Promise<ReviewActionResult> {
  await requireAnyRole(["OWNER", "ADMIN"]);

  if (
    typeof reviewIdInput !== "string" ||
    !/^[1-9]\d*$/.test(reviewIdInput)
  ) {
    return {
      success: false,
      error: "ID ulasan tidak valid.",
    };
  }

  if (targetStatus !== "PUBLISHED" && targetStatus !== "HIDDEN") {
    return {
      success: false,
      error: "Status ulasan tidak valid.",
    };
  }

  try {
    const reviewId = BigInt(reviewIdInput);

    const review = await prisma.review.findUnique({
      where: { id: reviewId },
      select: {
        userId: true,
        status: true,
        product: {
          select: {
            name: true,
            slug: true,
          },
        },
      },
    });

    if (!review) {
      return {
        success: false,
        error: "Ulasan tidak ditemukan.",
      };
    }

    if (review.status === "REPORTED") {
      return {
        success: false,
        error: "Ulasan yang dilaporkan belum dapat dimoderasi.",
      };
    }

    if (review.status === targetStatus) {
      return {
        success: true,
      };
    }

    const updated = await prisma.$transaction(async (tx) => {
      const result = await tx.review.updateMany({
        where: {
          id: reviewId,
          status: review.status,
        },
        data: {
          status: targetStatus,
        },
      });

      if (result.count !== 1) {
        return false;
      }

      const published = targetStatus === "PUBLISHED";

      await tx.notification.create({
        data: {
          userId: review.userId,
          title: published
            ? "Ulasan diterbitkan"
            : "Ulasan disembunyikan",
          message: published
            ? `Ulasanmu untuk produk ${review.product.name} telah diterbitkan dan dapat dilihat pelanggan lain.`
            : `Ulasanmu untuk produk ${review.product.name} disembunyikan oleh tim moderasi.`,
          type: published ? "REVIEW_PUBLISHED" : "REVIEW_HIDDEN",
          referenceType: "REVIEW",
          referenceId: reviewId,
        },
      });

      return true;
    });

    if (!updated) {
      return {
        success: false,
        error: "Status ulasan telah berubah. Silakan muat ulang halaman.",
      };
    }

    revalidatePath("/owner/reviews");
    revalidatePath("/admin/reviews");
    revalidatePath(`/products/${review.product.slug}`);

    return {
      success: true,
    };
  } catch (error) {
    console.error("Set review status error:", error);

    return {
      success: false,
      error: "Terjadi kesalahan saat memperbarui status ulasan.",
    };
  }
}
