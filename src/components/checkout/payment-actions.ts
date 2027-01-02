"use server";

import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";

type PaymentMethod =
  | "QRIS_SIMULATION"
  | "BANK_TRANSFER_SIMULATION"
  | "E_WALLET_SIMULATION";

type ActionResult =
  | {
      success: true;
      message: string;
    }
  | {
      success: false;
      message: string;
    };

const ALLOWED_PAYMENT_METHODS: PaymentMethod[] = [
  "QRIS_SIMULATION",
  "BANK_TRANSFER_SIMULATION",
  "E_WALLET_SIMULATION",
];

export async function selectPaymentMethodAction(input: {
  orderId: string;
  paymentMethod: PaymentMethod;
}): Promise<ActionResult> {
  try {
    const session = await auth();
    const customerId = session?.user?.id;

    if (!customerId || !/^[1-9]\d*$/.test(customerId)) {
      return {
        success: false,
        message: "Silakan login terlebih dahulu.",
      };
    }

    if (
      !input ||
      typeof input.orderId !== "string" ||
      !/^[1-9]\d*$/.test(input.orderId) ||
      !ALLOWED_PAYMENT_METHODS.includes(input.paymentMethod)
    ) {
      return {
        success: false,
        message: "Data pembayaran tidak valid.",
      };
    }

    const userId = BigInt(customerId);
    const orderId = BigInt(input.orderId);
    const now = new Date();

    await prisma.$transaction(async (tx) => {
      const customer = await tx.user.findFirst({
        where: {
          id: userId,
          status: "ACTIVE",
          role: {
            is: {
              name: "CUSTOMER",
            },
          },
        },
        select: {
          id: true,
        },
      });

      if (!customer) {
        throw new Error("Akun Customer tidak aktif atau tidak ditemukan.");
      }

      const order = await tx.order.findFirst({
        where: {
          id: orderId,
          userId,
          status: "PENDING_PAYMENT",
          paymentDeadline: {
            gt: now,
          },
        },
        include: {
          payments: {
            orderBy: {
              createdAt: "desc",
            },
            take: 1,
          },
        },
      });

      if (!order) {
        throw new Error(
          "Pesanan tidak ditemukan, sudah diproses, atau batas pembayaran telah berakhir.",
        );
      }

      const payment = order.payments[0];

      if (!payment || payment.status !== "UNPAID") {
        throw new Error("Metode pembayaran tidak dapat diubah saat ini.");
      }

      const paymentUpdate = await tx.payment.updateMany({
        where: {
          id: payment.id,
          orderId: order.id,
          status: "UNPAID",
        },
        data: {
          paymentMethod: input.paymentMethod,
        },
      });

      if (paymentUpdate.count !== 1) {
        throw new Error(
          "Status pembayaran berubah. Silakan muat ulang halaman.",
        );
      }
    });

    revalidatePath(`/account/orders/${input.orderId}`);

    return {
      success: true,
      message: "Metode pembayaran berhasil diperbarui.",
    };
  } catch (error) {
    console.error("Select payment method error:", error);

    return {
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Terjadi kesalahan saat memilih metode pembayaran.",
    };
  }
}

/**
 * Memproses pembayaran simulasi Customer.
 * Tidak ada transaksi uang sungguhan.
 */
export async function simulatePaymentAction(input: {
  orderId: string;
  paymentMethod: PaymentMethod;
}): Promise<ActionResult> {
  try {
    const session = await auth();
    const customerId = session?.user?.id;

    if (!customerId || !/^[1-9]\d*$/.test(customerId)) {
      return {
        success: false,
        message: "Silakan login terlebih dahulu.",
      };
    }

    if (
      !input ||
      typeof input.orderId !== "string" ||
      !/^[1-9]\d*$/.test(input.orderId) ||
      !ALLOWED_PAYMENT_METHODS.includes(input.paymentMethod)
    ) {
      return {
        success: false,
        message: "Data pembayaran tidak valid.",
      };
    }

    const userId = BigInt(customerId);
    const orderId = BigInt(input.orderId);
    const now = new Date();

    await prisma.$transaction(async (tx) => {
      const customer = await tx.user.findFirst({
        where: {
          id: userId,
          status: "ACTIVE",
          role: {
            is: {
              name: "CUSTOMER",
            },
          },
        },
        select: {
          id: true,
        },
      });

      if (!customer) {
        throw new Error("Akun Customer tidak aktif atau tidak ditemukan.");
      }

      const order = await tx.order.findFirst({
        where: {
          id: orderId,
          userId,
          status: "PENDING_PAYMENT",
          paymentDeadline: {
            gt: now,
          },
        },
        include: {
          payments: {
            orderBy: {
              createdAt: "desc",
            },
            take: 1,
          },
        },
      });

      if (!order) {
        throw new Error(
          "Pesanan tidak ditemukan, sudah diproses, atau batas pembayaran telah berakhir.",
        );
      }

      const payment = order.payments[0];

      if (!payment || payment.status !== "UNPAID") {
        throw new Error("Pembayaran tidak dapat diproses saat ini.");
      }

      const paymentAmount = Number(payment.amount);
      const orderAmount = Number(order.grandTotal);

      if (
        !Number.isSafeInteger(paymentAmount) ||
        !Number.isSafeInteger(orderAmount) ||
        paymentAmount <= 0 ||
        paymentAmount !== orderAmount
      ) {
        throw new Error("Nominal pembayaran tidak valid.");
      }

      const orderUpdate = await tx.order.updateMany({
        where: {
          id: order.id,
          userId,
          status: "PENDING_PAYMENT",
          paymentDeadline: {
            gt: now,
          },
        },
        data: {
          status: "PROCESSING",
        },
      });

      if (orderUpdate.count !== 1) {
        throw new Error("Pesanan sudah berubah. Silakan muat ulang halaman.");
      }

      const paymentUpdate = await tx.payment.updateMany({
        where: {
          id: payment.id,
          orderId: order.id,
          status: "UNPAID",
        },
        data: {
          paymentMethod: input.paymentMethod,
          status: "PAID",
          paidAt: now,
        },
      });

      if (paymentUpdate.count !== 1) {
        throw new Error(
          "Pembayaran sudah diproses. Silakan muat ulang halaman.",
        );
      }

      // Konfirmasi penggunaan voucher setelah pembayaran berhasil.
      await tx.voucherUsage.updateMany({
        where: {
          orderId: order.id,
          status: "RESERVED",
        },
        data: {
          status: "CONFIRMED",
          confirmedAt: now,
        },
      });

      // Beri tahu customer bahwa pembayaran berhasil.
      await tx.notification.create({
        data: {
          userId,
          title: "Pembayaran berhasil",
          message: `Pembayaran pesanan ${order.orderNumber} berhasil. Pesanan sedang diproses.`,
          type: "PAYMENT_PAID",
          referenceType: "ORDER",
          referenceId: order.id,
        },
      });
    });
    revalidatePath(`/account/orders/${input.orderId}`);
    revalidatePath("/account/orders");

    return {
      success: true,
      message: "Pembayaran simulasi berhasil. Pesanan sedang diproses.",
    };
  } catch (error) {
    console.error("Simulate payment error:", error);

    return {
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Terjadi kesalahan saat memproses pembayaran.",
    };
  }
}

/**
 * Membatalkan pesanan Customer yang belum dibayar.
 *
 * Stok dikembalikan dan voucher dilepaskan dalam transaksi
 * yang sama dengan perubahan status pesanan.
 */
export async function cancelOrderAction(
  orderIdInput: string,
): Promise<ActionResult> {
  try {
    const session = await auth();
    const customerId = session?.user?.id;

    if (!customerId || !/^[1-9]\d*$/.test(customerId)) {
      return {
        success: false,
        message: "Silakan login terlebih dahulu.",
      };
    }

    if (typeof orderIdInput !== "string" || !/^[1-9]\d*$/.test(orderIdInput)) {
      return {
        success: false,
        message: "Data pesanan tidak valid.",
      };
    }

    const userId = BigInt(customerId);
    const orderId = BigInt(orderIdInput);
    const now = new Date();

    await prisma.$transaction(async (tx) => {
      // Pastikan akun masih aktif dan merupakan Customer.
      const customer = await tx.user.findFirst({
        where: {
          id: userId,
          status: "ACTIVE",
          role: {
            is: {
              name: "CUSTOMER",
            },
          },
        },
        select: {
          id: true,
        },
      });

      if (!customer) {
        throw new Error("Akun Customer tidak aktif atau tidak ditemukan.");
      }

      // Ambil pesanan beserta pembayaran dan item.
      const order = await tx.order.findFirst({
        where: {
          id: orderId,
          userId,
          status: "PENDING_PAYMENT",
          paymentDeadline: {
            gt: now,
          },
        },
        include: {
          items: {
            select: {
              variantId: true,
              quantity: true,
            },
          },
          payments: {
            orderBy: {
              createdAt: "desc",
            },
            take: 1,
          },
        },
      });

      if (!order) {
        throw new Error(
          "Pesanan tidak ditemukan, sudah diproses, atau batas pembayaran telah berakhir.",
        );
      }

      const payment = order.payments[0];

      if (!payment || payment.status !== "UNPAID") {
        throw new Error(
          "Pesanan tidak dapat dibatalkan karena status pembayarannya sudah berubah.",
        );
      }

      // Ubah status pesanan secara bersyarat.
      // Ini mencegah pembatalan dan pengembalian stok berulang.
      const orderUpdate = await tx.order.updateMany({
        where: {
          id: order.id,
          userId,
          status: "PENDING_PAYMENT",
          paymentDeadline: {
            gt: now,
          },
        },
        data: {
          status: "CANCELLED",
          cancellationReason: "Dibatalkan oleh Customer.",
        },
      });

      if (orderUpdate.count !== 1) {
        throw new Error("Pesanan sudah berubah. Silakan muat ulang halaman.");
      }

      // Tandai pembayaran sebagai gagal karena pesanan dibatalkan.
      const paymentUpdate = await tx.payment.updateMany({
        where: {
          id: payment.id,
          orderId: order.id,
          status: "UNPAID",
        },
        data: {
          status: "FAILED",
        },
      });

      if (paymentUpdate.count !== 1) {
        throw new Error(
          "Status pembayaran berubah. Pembatalan pesanan dibatalkan.",
        );
      }

      // Kembalikan stok setiap produk.
      for (const item of order.items) {
        if (item.variantId === null) {
          throw new Error(
            `Varian produk pada pesanan ${order.orderNumber} tidak ditemukan. Stok tidak dapat dikembalikan.`,
          );
        }

        const variant = await tx.productVariant.findUnique({
          where: {
            id: item.variantId,
          },
          select: {
            id: true,
            stockQuantity: true,
          },
        });

        if (!variant) {
          throw new Error(
            `Varian produk ID ${item.variantId.toString()} tidak ditemukan.`,
          );
        }

        const stockBefore = variant.stockQuantity;
        const stockAfter = stockBefore + item.quantity;

        // Batas maksimum tipe unsigned integer MySQL.
        if (stockAfter > 4_294_967_295) {
          throw new Error(
            `Pengembalian stok varian ${variant.id.toString()} melebihi batas maksimum.`,
          );
        }

        await tx.productVariant.update({
          where: {
            id: variant.id,
          },
          data: {
            stockQuantity: {
              increment: item.quantity,
            },
          },
        });

        // Catat pengembalian stok.
        await tx.inventoryMovement.create({
          data: {
            variantId: variant.id,
            movementType: "RETURN",
            quantity: item.quantity,
            stockBefore,
            stockAfter,
            referenceType: "ORDER",
            referenceId: order.id,
            notes: `Pengembalian stok karena pesanan ${order.orderNumber} dibatalkan oleh Customer.`,
            createdBy: userId,
          },
        });
      }

      // Lepaskan voucher yang masih dipesan.
      await tx.voucherUsage.updateMany({
        where: {
          orderId: order.id,
          status: "RESERVED",
        },
        data: {
          status: "RELEASED",
          releasedAt: now,
        },
      });
    });

    revalidatePath(`/account/orders/${orderIdInput}`);
    revalidatePath("/account/orders");
    revalidatePath("/cart");

    return {
      success: true,
      message: "Pesanan berhasil dibatalkan dan stok telah dikembalikan.",
    };
  } catch (error) {
    console.error("Cancel order error:", error);

    return {
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Terjadi kesalahan saat membatalkan pesanan.",
    };
  }
}
