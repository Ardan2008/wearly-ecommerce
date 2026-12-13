"use server";

import { randomUUID } from "node:crypto";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";

type CreateOrderInput = {
  addressId: string;
  shippingOptionId: string;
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
                        orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }],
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

      const shippingCost = Number(shippingOption.shippingCost);
      const grandTotal = subtotal + shippingCost;

      if (
        !Number.isSafeInteger(subtotal) ||
        !Number.isSafeInteger(shippingCost) ||
        !Number.isSafeInteger(grandTotal) ||
        grandTotal <= 0
      ) {
        throw new Error("Total pembayaran tidak valid.");
      }

      const now = new Date();
      const paymentDeadline = new Date(now.getTime() + 24 * 60 * 60 * 1000);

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
          voucherDiscountTotal: 0,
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

      // Simpan snapshot pilihan pengiriman.
      await tx.shipment.create({
        data: {
          orderId: order.id,
          shippingOptionId: shippingOption.id,
          courierName: shippingOption.courierName,
          serviceName: shippingOption.serviceName,
          shippingCost,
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
