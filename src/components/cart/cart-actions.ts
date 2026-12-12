"use server";

import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";

export type CartActionResult = {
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

export async function addToCartAction(
  variantIdInput: string,
  quantityInput: number,
): Promise<CartActionResult> {
  const userId = await getCustomerId();

  if (!userId) {
    return {
      success: false,
      message: "Silakan login menggunakan akun pelanggan terlebih dahulu.",
    };
  }

  if (
    !Number.isSafeInteger(quantityInput) ||
    quantityInput < 1 ||
    quantityInput > 99
  ) {
    return { success: false, message: "Jumlah pembelian tidak valid." };
  }

  if (!/^[1-9]\d*$/.test(variantIdInput)) {
    return { success: false, message: "Varian produk tidak valid." };
  }

  try {
    const variantId = BigInt(variantIdInput);

    await prisma.$transaction(async (tx) => {
      const variant = await tx.productVariant.findFirst({
        where: {
          id: variantId,
          isActive: true,
          product: {
            status: "ACTIVE",
            category: { isActive: true },
          },
        },
        select: {
          id: true,
          stockQuantity: true,
        },
      });

      if (!variant) throw new Error("VARIANT_NOT_AVAILABLE");
      if (variant.stockQuantity <= 0) throw new Error("OUT_OF_STOCK");

      const cart = await tx.cart.upsert({
        where: { userId },
        create: { userId },
        update: {},
        select: { id: true },
      });

      const existingItem = await tx.cartItem.findUnique({
        where: {
          cartId_variantId: {
            cartId: cart.id,
            variantId,
          },
        },
        select: { quantity: true },
      });

      const newQuantity = (existingItem?.quantity ?? 0) + quantityInput;

      if (newQuantity > variant.stockQuantity) {
        throw new Error("INSUFFICIENT_STOCK");
      }

      await tx.cartItem.upsert({
        where: {
          cartId_variantId: {
            cartId: cart.id,
            variantId,
          },
        },
        create: {
          cartId: cart.id,
          variantId,
          quantity: quantityInput,
        },
        update: {
          quantity: newQuantity,
        },
      });
    });

    revalidatePath("/cart");

    return {
      success: true,
      message: "Produk berhasil ditambahkan ke keranjang.",
    };
  } catch (error) {
    console.error("Add to cart error:", error);

    if (error instanceof Error) {
      const messages: Record<string, string> = {
        VARIANT_NOT_AVAILABLE: "Varian produk sudah tidak tersedia.",
        OUT_OF_STOCK: "Maaf, produk sedang kehabisan stok.",
        INSUFFICIENT_STOCK: "Jumlah pembelian melebihi stok yang tersedia.",
      };

      if (messages[error.message]) {
        return { success: false, message: messages[error.message] };
      }
    }

    return {
      success: false,
      message: "Gagal menambahkan produk. Silakan coba kembali.",
    };
  }
}

export async function updateCartItemQuantityAction(
  itemIdInput: string,
  quantityInput: number,
): Promise<CartActionResult> {
  const userId = await getCustomerId();

  if (!userId) {
    return {
      success: false,
      message: "Silakan login menggunakan akun pelanggan terlebih dahulu.",
    };
  }

  if (
    !/^[1-9]\d*$/.test(itemIdInput) ||
    !Number.isSafeInteger(quantityInput) ||
    quantityInput < 1 ||
    quantityInput > 99
  ) {
    return { success: false, message: "Data jumlah produk tidak valid." };
  }

  try {
    const itemId = BigInt(itemIdInput);

    await prisma.$transaction(async (tx) => {
      const item = await tx.cartItem.findFirst({
        where: {
          id: itemId,
          cart: { userId },
        },
        include: {
          variant: {
            include: {
              product: {
                include: {
                  category: {
                    select: { isActive: true },
                  },
                },
              },
            },
          },
        },
      });

      if (!item) throw new Error("CART_ITEM_NOT_FOUND");

      // Pengurangan jumlah tetap diperbolehkan meskipun stok
      // saat ini sudah berkurang atau produk tidak aktif.
      if (quantityInput > item.quantity) {
        const variant = item.variant;

        if (
          !variant.isActive ||
          variant.product.status !== "ACTIVE" ||
          !variant.product.category.isActive
        ) {
          throw new Error("PRODUCT_NOT_AVAILABLE");
        }

        if (quantityInput > variant.stockQuantity) {
          throw new Error("INSUFFICIENT_STOCK");
        }
      }

      await tx.cartItem.update({
        where: { id: itemId },
        data: { quantity: quantityInput },
      });
    });

    revalidatePath("/cart");

    return {
      success: true,
      message: "Jumlah produk berhasil diperbarui.",
    };
  } catch (error) {
    console.error("Update cart item error:", error);

    if (error instanceof Error) {
      const messages: Record<string, string> = {
        CART_ITEM_NOT_FOUND: "Produk tidak ditemukan di keranjang.",
        PRODUCT_NOT_AVAILABLE: "Produk sudah tidak tersedia.",
        INSUFFICIENT_STOCK: "Jumlah melebihi stok yang tersedia.",
      };

      if (messages[error.message]) {
        return { success: false, message: messages[error.message] };
      }
    }

    return {
      success: false,
      message: "Gagal memperbarui jumlah produk.",
    };
  }
}

export async function removeCartItemAction(
  itemIdInput: string,
): Promise<CartActionResult> {
  const userId = await getCustomerId();

  if (!userId) {
    return {
      success: false,
      message: "Silakan login menggunakan akun pelanggan terlebih dahulu.",
    };
  }

  if (!/^[1-9]\d*$/.test(itemIdInput)) {
    return { success: false, message: "Data produk tidak valid." };
  }

  try {
    const itemId = BigInt(itemIdInput);

    const result = await prisma.cartItem.deleteMany({
      where: {
        id: itemId,
        cart: { userId },
      },
    });

    if (result.count === 0) {
      return {
        success: false,
        message: "Produk tidak ditemukan di keranjang.",
      };
    }

    revalidatePath("/cart");

    return {
      success: true,
      message: "Produk berhasil dihapus dari keranjang.",
    };
  } catch (error) {
    console.error("Remove cart item error:", error);

    return {
      success: false,
      message: "Gagal menghapus produk dari keranjang.",
    };
  }
}
