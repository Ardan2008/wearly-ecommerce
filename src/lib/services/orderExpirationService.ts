import "server-only";

import { prisma } from "@/lib/prisma";

/**
 * Memproses pesanan Customer yang sudah melewati batas pembayaran.
 *
 * Fungsi ini dipanggil ketika Customer membuka halaman daftar
 * pesanan atau detail pesanan.
 */
export async function expireOverdueOrdersForCustomer(
  customerId: bigint,
): Promise<void> {
  const now = new Date();

  // Cari pesanan yang sudah melewati batas pembayaran.
  const overdueOrders = await prisma.order.findMany({
    where: {
      userId: customerId,
      status: "PENDING_PAYMENT",
      paymentDeadline: {
        lte: now,
      },
    },
    select: {
      id: true,
    },
  });

  for (const candidate of overdueOrders) {
    try {
      await prisma.$transaction(async (tx) => {
        // Ambil ulang pesanan di dalam transaksi.
        const order = await tx.order.findFirst({
          where: {
            id: candidate.id,
            userId: customerId,
            status: "PENDING_PAYMENT",
            paymentDeadline: {
              lte: now,
            },
          },
          select: {
            id: true,
            orderNumber: true,
            items: {
              select: {
                variantId: true,
                quantity: true,
              },
            },
            payments: {
              select: {
                status: true,
              },
            },
          },
        });

        if (!order) return;

        // Jangan membatalkan pesanan yang sudah dibayar.
        if (order.payments.some((payment) => payment.status === "PAID")) {
          return;
        }

        // Pastikan hanya satu proses yang berhasil membatalkan pesanan.
        const orderUpdate = await tx.order.updateMany({
          where: {
            id: order.id,
            userId: customerId,
            status: "PENDING_PAYMENT",
            paymentDeadline: {
              lte: now,
            },
          },
          data: {
            status: "CANCELLED",
            cancellationReason:
              "Pesanan dibatalkan otomatis karena batas pembayaran 24 jam telah berakhir.",
          },
        });

        // Jika sudah diproses oleh proses lain, jangan mengembalikan stok.
        if (orderUpdate.count !== 1) return;

        // Tandai pembayaran yang belum berhasil sebagai EXPIRED.
        await tx.payment.updateMany({
          where: {
            orderId: order.id,
            status: {
              in: [
                "UNPAID",
                "PENDING",
                "PENDING_VERIFICATION",
                "REJECTED",
                "FAILED",
              ],
            },
          },
          data: {
            status: "EXPIRED",
          },
        });

        // Kembalikan seluruh stok produk.
        for (const item of order.items) {
          // Jangan lanjutkan jika relasi varian sudah tidak tersedia.
          // Error akan membatalkan seluruh transaksi.
          if (item.variantId === null) {
            throw new Error(
              `Varian produk pada pesanan ${order.orderNumber} tidak ditemukan.`,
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

          if (!Number.isSafeInteger(stockAfter)) {
            throw new Error(
              `Perhitungan pengembalian stok tidak valid untuk varian ${variant.id.toString()}.`,
            );
          }

          // Tambahkan stok kembali.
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

          // Catat pengembalian stok ke riwayat inventaris.
          await tx.inventoryMovement.create({
            data: {
              variantId: variant.id,
              movementType: "RETURN",
              quantity: item.quantity,
              stockBefore,
              stockAfter,
              referenceType: "ORDER",
              referenceId: order.id,
              notes: `Pengembalian stok otomatis karena pesanan ${order.orderNumber} kedaluwarsa.`,
              createdBy: null,
            },
          });
        }

        // Lepaskan voucher yang masih berstatus RESERVED.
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
    } catch (error) {
      // Transaksi pesanan yang gagal akan di-rollback.
      // Kegagalan satu pesanan tidak menghentikan pesanan lainnya.
      console.error(
        `Gagal memproses kedaluwarsa pesanan ${candidate.id.toString()}:`,
        error,
      );
    }
  }
}
