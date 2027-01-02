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

function parseOrderId(orderIdInput: string): bigint | null {
  if (
    typeof orderIdInput !== "string" ||
    !/^[1-9]\d*$/.test(orderIdInput)
  ) {
    return null;
  }

  return BigInt(orderIdInput);
}

export async function cancelOrderByStaffAction(
  orderIdInput: string,
): Promise<ActionResult> {
  try {
    const { session } = await requireAnyRole(["OWNER", "ADMIN"]);

    const orderId = parseOrderId(orderIdInput);

    if (orderId === null) {
      return {
        success: false,
        message: "Invalid order ID.",
      };
    }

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

export async function startShipmentAction(
  orderIdInput: string,
  trackingNumberInput: string,
): Promise<ActionResult> {
  try {
    await requireAnyRole(["OWNER", "ADMIN"]);

    const orderId = parseOrderId(orderIdInput);

    if (orderId === null) {
      return {
        success: false,
        message: "Invalid order ID.",
      };
    }

    const trackingNumber = trackingNumberInput.trim();

    if (!trackingNumber || trackingNumber.length > 100) {
      return {
        success: false,
        message: "Tracking number must contain 1 to 100 characters.",
      };
    }

    const now = new Date();

    await prisma.$transaction(async (tx) => {
      const order = await tx.order.findFirst({
        where: {
          id: orderId,
          status: "PROCESSING",
        },
        include: {
          payments: {
            orderBy: {
              createdAt: "desc",
            },
            take: 1,
          },
          shipment: true,
        },
      });

      if (!order) {
        throw new Error(
          "Order not found or is not ready for shipment.",
        );
      }

      const payment = order.payments[0];

      if (!payment || payment.status !== "PAID") {
        throw new Error(
          "Shipment can only start after payment has been confirmed.",
        );
      }

      if (
        !order.shipment ||
        order.shipment.status !== "PENDING" ||
        order.shipment.trackingNumber !== null
      ) {
        throw new Error(
          "Shipment is not in a valid state to start shipping.",
        );
      }

      const orderUpdate = await tx.order.updateMany({
        where: {
          id: order.id,
          status: "PROCESSING",
        },
        data: {
          status: "SHIPPED",
        },
      });

      if (orderUpdate.count !== 1) {
        throw new Error(
          "The order status has changed. Please refresh the page.",
        );
      }

      const shipmentUpdate = await tx.shipment.updateMany({
        where: {
          id: order.shipment.id,
          orderId: order.id,
          status: "PENDING",
          trackingNumber: null,
        },
        data: {
          trackingNumber,
          status: "SHIPPED",
          shippedAt: now,
        },
      });

      if (shipmentUpdate.count !== 1) {
        throw new Error(
          "The shipment status has changed. Please refresh the page.",
        );
      }
      await tx.shipmentEvent.create({
        data: {
          shipmentId: order.shipment.id,
          status: "SHIPPED",
          description: `Pesanan diserahkan kepada ${order.shipment.courierName}. Nomor resi: ${trackingNumber}.`,
        },
      });
      await tx.notification.create({
        data: {
          userId: order.userId,
          title: "Pesanan dikirim",
          message: `Pesanan ${order.orderNumber} telah diserahkan kepada kurir. Nomor resi: ${trackingNumber}.`,
          type: "ORDER_SHIPPED",
          referenceType: "ORDER",
          referenceId: order.id,
        },
      });
    });

    revalidateOrderPaths(orderIdInput);

    return {
      success: true,
      message: "Shipment successfully started.",
    };
  } catch (error) {
    console.error("Start shipment error:", error);

    return {
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "An error occurred while starting the shipment.",
    };
  }
}

export async function markShipmentInTransitAction(
  orderIdInput: string,
): Promise<ActionResult> {
  try {
    await requireAnyRole(["OWNER", "ADMIN"]);

    const orderId = parseOrderId(orderIdInput);

    if (orderId === null) {
      return {
        success: false,
        message: "Invalid order ID.",
      };
    }

    await prisma.$transaction(async (tx) => {
      const order = await tx.order.findFirst({
        where: {
          id: orderId,
          status: "SHIPPED",
        },
        include: {
          shipment: true,
        },
      });

      if (!order || !order.shipment) {
        throw new Error(
          "Order or shipment not found.",
        );
      }

      if (order.shipment.status !== "SHIPPED") {
        throw new Error(
          "Only shipped orders can be marked as in transit.",
        );
      }

      const shipmentUpdate = await tx.shipment.updateMany({
        where: {
          id: order.shipment.id,
          orderId: order.id,
          status: "SHIPPED",
        },
        data: {
          status: "IN_TRANSIT",
        },
      });

      if (shipmentUpdate.count !== 1) {
        throw new Error(
          "The shipment status has changed. Please refresh the page.",
        );
      }
      await tx.shipmentEvent.create({
        data: {
          shipmentId: order.shipment.id,
          status: "IN_TRANSIT",
          description: "Paket sedang dalam perjalanan menuju alamat tujuan.",
        },
      });
      await tx.notification.create({
        data: {
          userId: order.userId,
          title: "Pesanan dalam perjalanan",
          message: `Pesanan ${order.orderNumber} sedang dalam perjalanan menuju alamatmu.`,
          type: "ORDER_IN_TRANSIT",
          referenceType: "ORDER",
          referenceId: order.id,
        },
      });
    });

    revalidateOrderPaths(orderIdInput);

    return {
      success: true,
      message: "Shipment successfully marked as in transit.",
    };
  } catch (error) {
    console.error("Mark shipment in transit error:", error);

    return {
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "An error occurred while updating the shipment status.",
    };
  }
}

export async function markShipmentDeliveredAction(
  orderIdInput: string,
): Promise<ActionResult> {
  try {
    await requireAnyRole(["OWNER", "ADMIN"]);

    const orderId = parseOrderId(orderIdInput);

    if (orderId === null) {
      return {
        success: false,
        message: "Invalid order ID.",
      };
    }

    const now = new Date();

    await prisma.$transaction(async (tx) => {
      const order = await tx.order.findFirst({
        where: {
          id: orderId,
          status: "SHIPPED",
        },
        include: {
          shipment: true,
        },
      });

      if (!order || !order.shipment) {
        throw new Error(
          "Order or shipment not found.",
        );
      }

      if (
        order.shipment.status !== "SHIPPED" &&
        order.shipment.status !== "IN_TRANSIT"
      ) {
        throw new Error(
          "Only shipped or in-transit orders can be marked as delivered.",
        );
      }

      const shipmentUpdate = await tx.shipment.updateMany({
        where: {
          id: order.shipment.id,
          orderId: order.id,
          status: {
            in: ["SHIPPED", "IN_TRANSIT"],
          },
        },
        data: {
          status: "DELIVERED",
          deliveredAt: now,
        },
      });

      if (shipmentUpdate.count !== 1) {
        throw new Error(
          "The shipment status has changed. Please refresh the page.",
        );
      }
      await tx.shipmentEvent.create({
        data: {
          shipmentId: order.shipment.id,
          status: "DELIVERED",
          description: "Paket telah diterima oleh customer.",
        },
      });

      const orderUpdate = await tx.order.updateMany({
        where: {
          id: order.id,
          status: "SHIPPED",
        },
        data: {
          status: "DELIVERED",
        },
      });

      if (orderUpdate.count !== 1) {
        throw new Error(
          "The order status has changed. Please refresh the page.",
        );
      }
      await tx.notification.create({
        data: {
          userId: order.userId,
          title: "Pesanan diterima",
          message: `Pesanan ${order.orderNumber} telah ditandai selesai.`,
          type: "ORDER_DELIVERED",
          referenceType: "ORDER",
          referenceId: order.id,
        },
      });
    });

    revalidateOrderPaths(orderIdInput);

    return {
      success: true,
      message: "Order successfully marked as delivered.",
    };
  } catch (error) {
    console.error("Mark shipment delivered error:", error);

    return {
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "An error occurred while completing the shipment.",
    };
  }
}
