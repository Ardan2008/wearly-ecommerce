"use server";

import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";

export type WishlistActionResult = {
  success: boolean;
  message: string;
  isWishlisted?: boolean;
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

export async function toggleWishlistAction(
  productIdInput: string,
): Promise<WishlistActionResult> {
  const userId = await getCustomerId();

  if (!userId) {
    return {
      success: false,
      message: "Silakan login menggunakan akun pelanggan terlebih dahulu.",
    };
  }

  if (!/^[1-9]\d*$/.test(productIdInput)) {
    return {
      success: false,
      message: "Produk tidak valid.",
    };
  }

  try {
    const productId = BigInt(productIdInput);

    const result = await prisma.$transaction(async (tx) => {
      const wishlist = await tx.wishlist.upsert({
        where: { userId },
        create: { userId },
        update: {},
        select: { id: true },
      });

      const existingItem = await tx.wishlistItem.findUnique({
        where: {
          wishlistId_productId: {
            wishlistId: wishlist.id,
            productId,
          },
        },
        select: { id: true },
      });

      if (existingItem) {
        await tx.wishlistItem.delete({
          where: { id: existingItem.id },
        });

        return false;
      }

      const product = await tx.product.findFirst({
        where: {
          id: productId,
          status: "ACTIVE",
          category: { isActive: true },
        },
        select: { id: true },
      });

      if (!product) {
        throw new Error("PRODUCT_NOT_AVAILABLE");
      }

      await tx.wishlistItem.create({
        data: {
          wishlistId: wishlist.id,
          productId,
        },
      });

      return true;
    });

    revalidatePath("/account/wishlist");

    return {
      success: true,
      message: result
        ? "Produk berhasil ditambahkan ke wishlist."
        : "Produk berhasil dihapus dari wishlist.",
      isWishlisted: result,
    };
  } catch (error) {
    if (error instanceof Error && error.message === "PRODUCT_NOT_AVAILABLE") {
      return {
        success: false,
        message: "Produk sudah tidak tersedia.",
      };
    }

    console.error("Toggle wishlist error:", error);

    return {
      success: false,
      message: "Gagal memperbarui wishlist. Silakan coba kembali.",
    };
  }
}

export async function removeWishlistItemAction(
  productIdInput: string,
): Promise<WishlistActionResult> {
  const userId = await getCustomerId();

  if (!userId) {
    return {
      success: false,
      message: "Silakan login menggunakan akun pelanggan terlebih dahulu.",
    };
  }

  if (!/^[1-9]\d*$/.test(productIdInput)) {
    return {
      success: false,
      message: "Produk tidak valid.",
    };
  }

  try {
    const productId = BigInt(productIdInput);

    const result = await prisma.wishlistItem.deleteMany({
      where: {
        productId,
        wishlist: { userId },
      },
    });

    if (result.count === 0) {
      return {
        success: false,
        message: "Produk tidak ditemukan di wishlist.",
      };
    }

    revalidatePath("/account/wishlist");

    return {
      success: true,
      message: "Produk berhasil dihapus dari wishlist.",
      isWishlisted: false,
    };
  } catch (error) {
    console.error("Remove wishlist item error:", error);

    return {
      success: false,
      message: "Gagal menghapus produk dari wishlist.",
    };
  }
}
