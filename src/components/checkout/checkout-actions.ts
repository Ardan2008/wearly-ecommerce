"use server";

import { randomUUID } from "node:crypto";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";

type CreateOrderInput = {
  addressId: string;
  shippingOptionId: string;
  voucherCode?: string;
};

type CreateOrderResult =
  | {
      success: true;
      message: string;
      orderId: string;
      orderNumber: string;
    }
  | {
      success: false;
      message: string;
    };

function formatVoucherCurrency(value: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value);
}

export async function createOrderAction(
  input: CreateOrderInput,
): Promise<CreateOrderResult> {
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
      typeof input.addressId !== "string" ||
      !/^[1-9]\d*$/.test(input.addressId) ||
      typeof input.shippingOptionId !== "string" ||
      !/^[1-9]\d*$/.test(input.shippingOptionId)
    ) {
      return {
        success: false,
        message: "Data checkout tidak valid.",
      };
    }

    if (
      input.voucherCode !== undefined &&
      (typeof input.voucherCode !== "string" ||
        input.voucherCode.trim().length > 50)
    ) {
      return {
        success: false,
        message: "Kode voucher tidak valid.",
      };
    }

    const voucherCode = input.voucherCode?.trim().toUpperCase() || null;

    const userId = BigInt(customerId);
    const addressId = BigInt(input.addressId);
    const shippingOptionId = BigInt(input.shippingOptionId);

    const result = await prisma.$transaction(async (tx) => {
      // Pastikan akun masih aktif dan merupakan Customer.
      const customer = await tx.user.findFirst({
        where: {
          id: userId,
          role: {
            is: {
              name: "CUSTOMER",
            },
          },
          status: "ACTIVE",
        },
        select: { id: true },
      });

      if (!customer) {
        throw new Error("Akun Customer tidak aktif atau tidak ditemukan.");
      }

      // Pastikan alamat benar-benar milik Customer.
      const address = await tx.address.findFirst({
        where: {
          id: addressId,
          userId,
        },
      });

      if (!address) {
        throw new Error("Alamat pengiriman tidak ditemukan.");
      }

      // Ambil ongkos kirim langsung dari database.
      const shippingOption = await tx.shippingOption.findFirst({
        where: {
          id: shippingOptionId,
          isActive: true,
        },
      });

      if (!shippingOption) {
        throw new Error("Pilihan pengiriman sudah tidak tersedia.");
      }

      // Ambil keranjang beserta data produk terbaru.
      const cart = await tx.cart.findUnique({
        where: { userId },
        include: {
          items: {
            include: {
              variant: {
                include: {
                  product: {
                    include: {
                      category: true,
                      images: {
                        orderBy: [
                          { isPrimary: "desc" },
                          { sortOrder: "asc" },
                        ],
                      },
                    },
                  },
                  size: true,
                  color: true,
                },
              },
            },
          },
        },
      });

      if (!cart || cart.items.length === 0) {
        throw new Error("Keranjang belanja kosong.");
      }

      let subtotal = 0;

      const orderItems = cart.items.map((item) => {
        const variant = item.variant;
        const product = variant.product;

        if (
          !variant.isActive ||
          variant.stockQuantity < item.quantity ||
          product.status !== "ACTIVE" ||
          !product.category.isActive
        ) {
          throw new Error(
            `Produk ${product.name} tidak tersedia atau stok tidak mencukupi.`,
          );
        }

        const unitPrice = Number(variant.price);
        const itemSubtotal = unitPrice * item.quantity;

        subtotal += itemSubtotal;

        return {
          variantId: variant.id,
          productName: product.name,
          sku: variant.sku,
          sizeName: variant.size.name,
          colorName: variant.color.name,
          productImage: product.images?.[0]?.imageUrl ?? null,
          unitPrice,
          discountAmount: 0,
          quantity: item.quantity,
          subtotal: itemSubtotal,
        };
      });

      const now = new Date();
      const shippingCost = Number(shippingOption.shippingCost);

      // Validasi dan perhitungan voucher.
      let voucherId: bigint | null = null;
      let voucherDiscountTotal = 0;

      if (voucherCode) {
        const voucher = await tx.voucher.findUnique({
          where: {
            code: voucherCode,
          },
        });

        if (!voucher) {
          throw new Error("Kode voucher tidak ditemukan.");
        }

        if (!voucher.isActive) {
          throw new Error("Voucher sedang tidak aktif.");
        }

        if (now < voucher.startsAt || now > voucher.expiresAt) {
          throw new Error(
            "Voucher belum berlaku atau sudah kedaluwarsa.",
          );
        }

        const minimumPurchase = Number(voucher.minimumPurchase);
        const discountValue = Number(voucher.discountValue);
        const maximumDiscount =
          voucher.maximumDiscount === null
            ? null
            : Number(voucher.maximumDiscount);

        if (
          !Number.isSafeInteger(minimumPurchase) ||
          minimumPurchase < 0 ||
          !Number.isSafeInteger(discountValue) ||
          !Number.isSafeInteger(subtotal)
        ) {
          throw new Error("Konfigurasi voucher tidak valid.");
        }

        if (subtotal < minimumPurchase) {
          throw new Error(
            `Minimum pembelian untuk voucher ini adalah ${formatVoucherCurrency(minimumPurchase)}.`,
          );
        }

        // Periksa batas penggunaan global.
        if (voucher.usageLimit !== null) {
          const totalUsage = await tx.voucherUsage.count({
            where: {
              voucherId: voucher.id,
              status: {
                in: ["RESERVED", "CONFIRMED"],
              },
            },
          });

          if (totalUsage >= voucher.usageLimit) {
            throw new Error("Kuota penggunaan voucher sudah habis.");
          }
        }

        // Periksa batas penggunaan per Customer.
        if (voucher.usageLimitPerUser !== null) {
          const userUsage = await tx.voucherUsage.count({
            where: {
              voucherId: voucher.id,
              userId,
              status: {
                in: ["RESERVED", "CONFIRMED"],
              },
            },
          });

          if (userUsage >= voucher.usageLimitPerUser) {
            throw new Error(
              "Kamu sudah mencapai batas penggunaan voucher ini.",
            );
          }
        }

        // Hitung diskon.
        if (voucher.discountType === "PERCENTAGE") {
          if (discountValue < 1 || discountValue > 100) {
            throw new Error(
              "Persentase diskon voucher tidak valid.",
            );
          }

          voucherDiscountTotal = Math.round(
            (subtotal * discountValue) / 100,
          );

          if (maximumDiscount !== null) {
            if (
              !Number.isSafeInteger(maximumDiscount) ||
              maximumDiscount < 0
            ) {
              throw new Error(
                "Batas maksimum diskon tidak valid.",
              );
            }

            voucherDiscountTotal = Math.min(
              voucherDiscountTotal,
              maximumDiscount,
            );
          }
        } else if (voucher.discountType === "FIXED") {
          if (discountValue <= 0) {
            throw new Error("Nominal diskon voucher tidak valid.");
          }

          voucherDiscountTotal = discountValue;
        } else {
          throw new Error("Jenis diskon voucher tidak dikenal.");
        }

        // Diskon tidak boleh melebihi subtotal.
        voucherDiscountTotal = Math.min(
          voucherDiscountTotal,
          subtotal,
        );

        voucherId = voucher.id;
      }

      const grandTotal =
        subtotal - voucherDiscountTotal + shippingCost;

      if (
        !Number.isSafeInteger(subtotal) ||
        !Number.isSafeInteger(shippingCost) ||
        !Number.isSafeInteger(voucherDiscountTotal) ||
        !Number.isSafeInteger(grandTotal) ||
        subtotal <= 0 ||
        shippingCost < 0 ||
        grandTotal <= 0
      ) {
        throw new Error("Total pembayaran tidak valid.");
      }

      const paymentDeadline = new Date(
        now.getTime() + 24 * 60 * 60 * 1000,
      );

      const orderNumber = `WRL-${Date.now()}-${randomUUID()
        .slice(0, 8)
        .toUpperCase()}`;

      // Buat pesanan beserta snapshot alamat dan harga.
      const order = await tx.order.create({
        data: {
          userId,
          orderNumber,
          status: "PENDING_PAYMENT",
          subtotal,
          productDiscountTotal: 0,
          voucherId,
          voucherDiscountTotal,
          shippingCost,
          grandTotal,
          paymentDeadline,

          recipientName: address.recipientName,
          recipientPhone: address.phone,
          province: address.province,
          city: address.city,
          district: address.district,
          village: address.village,
          postalCode: address.postalCode,
          shippingAddress: address.addressDetail,

          items: {
            create: orderItems,
          },
        },
      });

      // Reservasi voucher untuk pesanan baru.
      if (voucherId !== null) {
        await tx.voucherUsage.create({
          data: {
            voucherId,
            userId,
            orderId: order.id,
            discountAmount: voucherDiscountTotal,
            status: "RESERVED",
            reservedAt: now,
          },
        });
      }

      // Kurangi stok secara atomik dan catat pergerakan inventaris.
      for (const item of cart.items) {
        const variant = item.variant;
        const stockBefore = variant.stockQuantity;
        const stockAfter = stockBefore - item.quantity;

        const stockUpdate = await tx.productVariant.updateMany({
          where: {
            id: variant.id,
            isActive: true,
            stockQuantity: {
              gte: item.quantity,
            },
          },
          data: {
            stockQuantity: {
              decrement: item.quantity,
            },
          },
        });

        if (stockUpdate.count !== 1) {
          throw new Error(
            `Stok produk ${variant.product.name} berubah. Silakan ulangi checkout.`,
          );
        }

        await tx.inventoryMovement.create({
          data: {
            variantId: variant.id,
            movementType: "OUT",
            quantity: item.quantity,
            stockBefore,
            stockAfter,
            referenceType: "ORDER",
            referenceId: order.id,
            notes: `Pesanan ${order.orderNumber}`,
            createdBy: userId,
          },
        });
      }

      // Simpan snapshot pilihan pengiriman beserta riwayat awal.
      await tx.shipment.create({
        data: {
          orderId: order.id,
          shippingOptionId: shippingOption.id,
          courierName: shippingOption.courierName,
          serviceName: shippingOption.serviceName,
          shippingCost,
          events: {
            create: {
              status: "PENDING",
              description: "Pesanan dibuat dan menunggu proses pengiriman.",
            },
          },
        },
      });

      // Buat data pembayaran awal.
      await tx.payment.create({
        data: {
          orderId: order.id,
          paymentMethod: "BANK_TRANSFER",
          amount: grandTotal,
          status: "UNPAID",
        },
      });

      // Keranjang dikosongkan hanya jika seluruh proses berhasil.
      await tx.cartItem.deleteMany({
        where: {
          cartId: cart.id,
        },
      });

      // Beri tahu customer bahwa pesanan berhasil dibuat.
      await tx.notification.create({
        data: {
          userId,
          title: "Pesanan berhasil dibuat",
          message: `Pesanan ${order.orderNumber} berhasil dibuat. Silakan selesaikan pembayaran sebelum batas waktu.`,
          type: "ORDER_CREATED",
          referenceType: "ORDER",
          referenceId: order.id,
        },
      });

      return {
        orderId: order.id.toString(),
        orderNumber: order.orderNumber,
      };
    });

    revalidatePath("/cart");
    revalidatePath("/checkout");
    revalidatePath("/account/orders");

    return {
      success: true,
      message: "Pesanan berhasil dibuat.",
      ...result,
    };
  } catch (error) {
    console.error("Create order error:", error);

    return {
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Terjadi kesalahan saat membuat pesanan.",
    };
  }
}

type ValidateVoucherResult =
  | {
      success: true;
      code: string;
      name: string;
      discountAmount: number;
    }
  | {
      success: false;
      message: string;
    };

export async function validateVoucherAction(
  codeInput: string,
): Promise<ValidateVoucherResult> {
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
      typeof codeInput !== "string" ||
      !codeInput.trim() ||
      codeInput.trim().length > 50
    ) {
      return {
        success: false,
        message: "Masukkan kode voucher yang valid.",
      };
    }

    const userId = BigInt(customerId);
    const code = codeInput.trim().toUpperCase();

    const customer = await prisma.user.findFirst({
      where: {
        id: userId,
        role: {
          is: {
            name: "CUSTOMER",
          },
        },
        status: "ACTIVE",
      },
      select: { id: true },
    });

    if (!customer) {
      return {
        success: false,
        message: "Akun Customer tidak aktif atau tidak ditemukan.",
      };
    }

    const cart = await prisma.cart.findUnique({
      where: { userId },
      include: {
        items: {
          include: {
            variant: {
              select: {
                price: true,
              },
            },
          },
        },
      },
    });

    if (!cart || cart.items.length === 0) {
      return {
        success: false,
        message: "Keranjang belanja kosong.",
      };
    }

    const subtotal = cart.items.reduce(
      (total, item) =>
        total + Number(item.variant.price) * item.quantity,
      0,
    );

    if (!Number.isSafeInteger(subtotal) || subtotal <= 0) {
      return {
        success: false,
        message: "Subtotal keranjang tidak valid.",
      };
    }

    const voucher = await prisma.voucher.findUnique({
      where: { code },
    });

    if (!voucher) {
      return {
        success: false,
        message: "Kode voucher tidak ditemukan.",
      };
    }

    const now = new Date();

    if (!voucher.isActive) {
      return {
        success: false,
        message: "Voucher sedang tidak aktif.",
      };
    }

    if (now < voucher.startsAt || now > voucher.expiresAt) {
      return {
        success: false,
        message: "Voucher belum berlaku atau sudah kedaluwarsa.",
      };
    }

    const minimumPurchase = Number(voucher.minimumPurchase);
    const discountValue = Number(voucher.discountValue);
    const maximumDiscount =
      voucher.maximumDiscount === null
        ? null
        : Number(voucher.maximumDiscount);

    if (
      !Number.isSafeInteger(minimumPurchase) ||
      minimumPurchase < 0 ||
      !Number.isSafeInteger(discountValue)
    ) {
      return {
        success: false,
        message: "Konfigurasi voucher tidak valid.",
      };
    }

    if (subtotal < minimumPurchase) {
      return {
        success: false,
        message: `Minimum pembelian untuk voucher ini adalah ${formatVoucherCurrency(minimumPurchase)}.`,
      };
    }

    if (voucher.usageLimit !== null) {
      const totalUsage = await prisma.voucherUsage.count({
        where: {
          voucherId: voucher.id,
          status: {
            in: ["RESERVED", "CONFIRMED"],
          },
        },
      });

      if (totalUsage >= voucher.usageLimit) {
        return {
          success: false,
          message: "Kuota penggunaan voucher sudah habis.",
        };
      }
    }

    if (voucher.usageLimitPerUser !== null) {
      const userUsage = await prisma.voucherUsage.count({
        where: {
          voucherId: voucher.id,
          userId,
          status: {
            in: ["RESERVED", "CONFIRMED"],
          },
        },
      });

      if (userUsage >= voucher.usageLimitPerUser) {
        return {
          success: false,
          message: "Kamu sudah mencapai batas penggunaan voucher ini.",
        };
      }
    }

    let discountAmount = 0;

    if (voucher.discountType === "PERCENTAGE") {
      if (discountValue < 1 || discountValue > 100) {
        return {
          success: false,
          message: "Persentase diskon voucher tidak valid.",
        };
      }

      discountAmount = Math.round(
        (subtotal * discountValue) / 100,
      );

      if (maximumDiscount !== null) {
        if (
          !Number.isSafeInteger(maximumDiscount) ||
          maximumDiscount < 0
        ) {
          return {
            success: false,
            message: "Batas maksimum diskon tidak valid.",
          };
        }

        discountAmount = Math.min(
          discountAmount,
          maximumDiscount,
        );
      }
    } else if (voucher.discountType === "FIXED") {
      if (discountValue <= 0) {
        return {
          success: false,
          message: "Nominal diskon voucher tidak valid.",
        };
      }

      discountAmount = discountValue;
    } else {
      return {
        success: false,
        message: "Jenis diskon voucher tidak dikenal.",
      };
    }

    discountAmount = Math.min(discountAmount, subtotal);

    return {
      success: true,
      code: voucher.code,
      name: voucher.name,
      discountAmount,
    };
  } catch (error) {
    console.error("Validate voucher error:", error);

    return {
      success: false,
      message: "Terjadi kesalahan saat memvalidasi voucher.",
    };
  }
}
