"use server";

import { revalidatePath } from "next/cache";

import { prisma } from "@/lib/prisma";
import { requireAnyRole } from "@/lib/auth-guard";

type ActionResult = {
  success: boolean;
  message: string;
};

const OWNER_PATH = "/owner/orders";
const ADMIN_PATH = "/admin/orders";

function revalidateOrderPaths(orderId: string) {
  revalidatePath(OWNER_PATH);
  revalidatePath(ADMIN_PATH);
  revalidatePath(`${OWNER_PATH}/${orderId}`);
  revalidatePath(`${ADMIN_PATH}/${orderId}`);
  revalidatePath("/owner/dashboard");
  revalidatePath("/admin/dashboard");
}

export async function cancelOrderByStaffAction(
  orderIdInput: string,
): Promise<ActionResult> {
  try {
    const { session } = await requireAnyRole(["OWNER", "ADMIN"]);

    if (
      typeof orderIdInput !== "string" ||
      !/^[1-9]\d*$/.test(orderIdInput)
    ) {
      return {
        success: false,
        message: "Invalid order ID.",
      };
    }

    const orderId = BigInt(orderIdInput);
    const actorId = BigInt(session.user.id);
    const now = new Date();

    await prisma.$transaction(async (tx) => {
      const order = await tx.order.findFirst({
        where: {
          id: orderId,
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
          "Order not found, already processed, or payment deadline has expired.",
        );
      }

      const payment = order.payments[0];

      if (!payment || payment.status !== "UNPAID") {
        throw new Error(
          "This order cannot be cancelled because its payment status has changed.",
        );
      }

      const orderUpdate = await tx.order.updateMany({
        where: {
          id: order.id,
          status: "PENDING_PAYMENT",
          paymentDeadline: {
            gt: now,
          },
        },
        data: {
          status: "CANCELLED",
          cancellationReason: "Cancelled by Owner/Admin.",
        },
      });

      if (orderUpdate.count !== 1) {
        throw new Error(
          "The order status has changed. Please refresh the page.",
        );
      }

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
          "The payment status has changed. Order cancellation has been aborted.",
        );
      }

      for (const item of order.items) {
        if (item.variantId === null) {
          throw new Error(
            `Product variant for order ${order.orderNumber} was not found.`,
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
            `Product variant ID ${item.variantId.toString()} was not found.`,
          );
        }

        const stockBefore = variant.stockQuantity;
        const stockAfter = stockBefore + item.quantity;

        if (stockAfter > 4_294_967_295) {
          throw new Error(
            `Returning stock for variant ${variant.id.toString()} exceeds the maximum allowed quantity.`,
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

        await tx.inventoryMovement.create({
          data: {
            variantId: variant.id,
            movementType: "RETURN",
            quantity: item.quantity,
            stockBefore,
            stockAfter,
            referenceType: "ORDER",
            referenceId: order.id,
            notes: `Stock returned because order ${order.orderNumber} was cancelled by Owner/Admin.`,
            createdBy: actorId,
          },
        });
      }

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

    revalidateOrderPaths(orderIdInput);

    return {
      success: true,
      message: "Order successfully cancelled and stock has been restored.",
    };
  } catch (error) {
    console.error("Cancel order by staff error:", error);

    return {
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "An error occurred while cancelling the order.",
    };
  }
}
