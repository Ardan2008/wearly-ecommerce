"use server";

import { auth } from "@/auth";
import { cloudinary } from "@/lib/cloudinary";
import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";

export type ReviewActionResult = {
  success: boolean;
  message: string;
  reviewId?: string;
  mediaId?: string;
};

type ReviewMediaType = "IMAGE" | "VIDEO";

const IMAGE_FORMATS = ["jpg", "jpeg", "png", "webp"];
const VIDEO_FORMATS = ["mp4", "webm"];

const MAX_IMAGE_SIZE = 5 * 1024 * 1024;
const MAX_VIDEO_SIZE = 50 * 1024 * 1024;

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

function isValidId(value: string): boolean {
  return /^[1-9]\d*$/.test(value);
}

async function getEligibleReview(
  reviewId: bigint,
  userId: bigint,
) {
  return prisma.review.findFirst({
    where: {
      id: reviewId,
      userId,
      orderItem: {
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
    },
    select: {
      id: true,
      orderItem: {
        select: {
          orderId: true,
        },
      },
      product: {
        select: {
          slug: true,
        },
      },
    },
  });
}

function revalidateReviewPaths(orderId: bigint, productSlug: string) {
  revalidatePath(`/account/orders/${orderId.toString()}`);
  revalidatePath(`/products/${productSlug}`);
}

async function destroyReviewAsset(
  publicId: string,
  resourceType: "image" | "video",
): Promise<boolean> {
  try {
    const result = await cloudinary.uploader.destroy(publicId, {
      resource_type: resourceType,
      type: "upload",
      invalidate: true,
    });

    return result.result === "ok" || result.result === "not found";
  } catch (error) {
    console.error("Destroy review asset error:", error);
    return false;
  }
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
    !isValidId(orderItemIdInput)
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
    const orderItem = await prisma.orderItem.findFirst({
      where: {
        id: BigInt(orderItemIdInput),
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
        message: "Produk ini belum memenuhi syarat untuk diberikan ulasan.",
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

    let reviewId: bigint;

    if (existingReview) {
      const updatedReview = await prisma.review.update({
        where: { id: existingReview.id },
        data: {
          rating: ratingInput,
          comment: comment || null,
        },
        select: { id: true },
      });

      reviewId = updatedReview.id;
    } else {
      const createdReview = await prisma.review.create({
        data: {
          userId,
          productId,
          orderItemId: orderItem.id,
          rating: ratingInput,
          comment: comment || null,
        },
        select: { id: true },
      });

      reviewId = createdReview.id;
    }

    revalidateReviewPaths(orderItem.orderId, productSlug);

    return {
      success: true,
      reviewId: reviewId.toString(),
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

export async function attachReviewMediaAction(
  reviewIdInput: string,
  mediaType: ReviewMediaType,
  publicIdInput: string,
): Promise<ReviewActionResult> {
  const userId = await getCustomerId();

  if (!userId) {
    return {
      success: false,
      message: "Silakan login menggunakan akun pelanggan terlebih dahulu.",
    };
  }

  if (
    typeof reviewIdInput !== "string" ||
    !isValidId(reviewIdInput)
  ) {
    return {
      success: false,
      message: "Data ulasan tidak valid.",
    };
  }

  if (mediaType !== "IMAGE" && mediaType !== "VIDEO") {
    return {
      success: false,
      message: "Jenis media tidak valid.",
    };
  }

  const reviewId = BigInt(reviewIdInput);
  const expectedFolder = `wearly/reviews/${userId.toString()}/${reviewIdInput}`;
  const expectedPublicId = new RegExp(
    `^${expectedFolder}/review-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$`,
    "i",
  );

  // Cloudinary menggabungkan `folder` dan `public_id` saat upload,
  // sehingga public_id penuh harus sesuai folder pelanggan dan ulasan ini.
  if (
    typeof publicIdInput !== "string" ||
    !expectedPublicId.test(publicIdInput)
  ) {
    return {
      success: false,
      message: "Identitas media tidak valid.",
    };
  }

  const review = await getEligibleReview(reviewId, userId);

  if (!review) {
    return {
      success: false,
      message: "Ulasan tidak ditemukan atau belum memenuhi syarat.",
    };
  }

  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;

  if (!cloudName) {
    return {
      success: false,
      message: "Konfigurasi Cloudinary belum lengkap.",
    };
  }

  const resourceType = mediaType === "VIDEO" ? "video" : "image";

  try {
    const asset = (await cloudinary.api.resource(publicIdInput, {
      resource_type: resourceType,
      type: "upload",
    })) as {
      public_id?: string;
      asset_folder?: string;
      secure_url?: string;
      format?: string;
      bytes?: number;
      resource_type?: string;
    };

    const allowedFormats =
      mediaType === "VIDEO" ? VIDEO_FORMATS : IMAGE_FORMATS;

    const maxSize =
      mediaType === "VIDEO" ? MAX_VIDEO_SIZE : MAX_IMAGE_SIZE;

    const secureUrl = asset.secure_url;
    const format = asset.format?.toLowerCase();
    const bytes = asset.bytes;

    if (
      asset.public_id !== publicIdInput ||
      asset.asset_folder !== expectedFolder ||
      asset.resource_type !== resourceType ||
      !secureUrl ||
      !secureUrl.startsWith(
        `https://res.cloudinary.com/${cloudName}/${resourceType}/upload/`,
      ) ||
      !format ||
      !allowedFormats.includes(format) ||
      typeof bytes !== "number" ||
      !Number.isInteger(bytes) ||
      bytes <= 0 ||
      bytes > maxSize
    ) {
      await destroyReviewAsset(publicIdInput, resourceType);

      return {
        success: false,
        message: "File tidak valid atau tidak sesuai ketentuan upload.",
      };
    }

    const existingCount = await prisma.reviewMedia.count({
      where: {
        reviewId,
        type: mediaType,
      },
    });

    const limit = mediaType === "IMAGE" ? 5 : 1;

    if (existingCount >= limit) {
      await destroyReviewAsset(publicIdInput, resourceType);

      return {
        success: false,
        message:
          mediaType === "IMAGE"
            ? "Maksimal 5 foto untuk setiap ulasan."
            : "Maksimal 1 video untuk setiap ulasan.",
      };
    }

    let createdMedia: { id: bigint };
    try {
      createdMedia = await prisma.reviewMedia.create({
        data: {
          reviewId,
          type: mediaType,
          url: secureUrl,
          publicId: publicIdInput,
          format,
          bytes,
        },
        select: {
          id: true,
        },
      });
    } catch (error) {
      await destroyReviewAsset(publicIdInput, resourceType);

      throw error;
    }

    revalidateReviewPaths(
      review.orderItem.orderId,
      review.product.slug,
    );

    return {
      success: true,
      reviewId: reviewIdInput,
      mediaId: createdMedia.id.toString(),
      message:
        mediaType === "IMAGE"
          ? "Foto ulasan berhasil ditambahkan."
          : "Video ulasan berhasil ditambahkan.",
    };
  } catch (error) {
    console.error("Attach review media error:", error);

    return {
      success: false,
      message: "Gagal memverifikasi atau menyimpan media ulasan.",
    };
  }
}

export async function deleteReviewMediaAction(
  mediaIdInput: string,
): Promise<ReviewActionResult> {
  const userId = await getCustomerId();

  if (!userId) {
    return {
      success: false,
      message: "Silakan login menggunakan akun pelanggan terlebih dahulu.",
    };
  }

  if (
    typeof mediaIdInput !== "string" ||
    !isValidId(mediaIdInput)
  ) {
    return {
      success: false,
      message: "Data media tidak valid.",
    };
  }

  try {
    const media = await prisma.reviewMedia.findFirst({
      where: {
        id: BigInt(mediaIdInput),
        review: {
          userId,
          orderItem: {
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
        },
      },
      select: {
        id: true,
        type: true,
        publicId: true,
        review: {
          select: {
            id: true,
            orderItem: {
              select: {
                orderId: true,
              },
            },
            product: {
              select: {
                slug: true,
              },
            },
          },
        },
      },
    });

    if (!media) {
      return {
        success: false,
        message: "Media tidak ditemukan atau tidak dapat dihapus.",
      };
    }

    if (
      !media.publicId.startsWith(
        `wearly/reviews/${userId.toString()}/`,
      )
    ) {
      return {
        success: false,
        message: "Identitas media tidak valid.",
      };
    }

    const destroyed = await destroyReviewAsset(
      media.publicId,
      media.type === "VIDEO" ? "video" : "image",
    );

    if (!destroyed) {
      return {
        success: false,
        message: "Gagal menghapus file dari penyimpanan Cloudinary.",
      };
    }

    await prisma.reviewMedia.delete({
      where: {
        id: media.id,
      },
    });

    revalidateReviewPaths(
      media.review.orderItem.orderId,
      media.review.product.slug,
    );

    return {
      success: true,
      message: "Media ulasan berhasil dihapus.",
    };
  } catch (error) {
    console.error("Delete review media error:", error);

    return {
      success: false,
      message: "Terjadi kesalahan saat menghapus media ulasan.",
    };
  }
}
