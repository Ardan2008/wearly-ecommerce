import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  Ban,
  CalendarClock,
  CheckCircle2,
  CreditCard,
  MapPin,
  Package,
  Truck,
  UserRound,
} from "lucide-react";

import { prisma } from "@/lib/prisma";
import { OrderCancelButton } from "./order-cancel-button";
import { ShipmentActions } from "./shipment-actions";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

type OrderDetailPageProps = {
  orderId: string;
  basePath: "/owner" | "/admin";
};

const orderStatusLabels: Record<string, string> = {
  PENDING_PAYMENT: "Pending Payment",
  AWAITING_CONFIRMATION: "Awaiting Confirmation",
  PROCESSING: "Processing",
  SHIPPED: "Shipped",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
  REFUNDED: "Refunded",
};

const paymentStatusLabels: Record<string, string> = {
  UNPAID: "Unpaid",
  PENDING: "Pending",
  PENDING_VERIFICATION: "Pending Verification",
  PAID: "Paid",
  REJECTED: "Rejected",
  FAILED: "Failed",
  EXPIRED: "Expired",
  REFUNDED: "Refunded",
};

const paymentMethodLabels: Record<string, string> = {
  QRIS_SIMULATION: "QRIS (Simulation)",
  BANK_TRANSFER_SIMULATION: "Bank Transfer (Simulation)",
  E_WALLET_SIMULATION: "E-Wallet (Simulation)",
  SIMULATION: "Simulated Payment",
  BANK_TRANSFER: "Bank Transfer",
};

const shipmentStatusLabels: Record<string, string> = {
  PENDING: "Pending Shipment",
  SHIPPED: "Shipped",
  IN_TRANSIT: "In Transit",
  DELIVERED: "Delivered",
  FAILED: "Delivery Failed",
};

function formatRupiah(value: number) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value);
}

function formatDate(date: Date) {
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

function getOrderBadgeVariant(status: string) {
  if (status === "CANCELLED" || status === "REFUNDED") {
    return "destructive" as const;
  }

  if (status === "DELIVERED") {
    return "default" as const;
  }

  return "secondary" as const;
}

function getPaymentBadgeVariant(status: string) {
  if (status === "PAID") return "default" as const;
  if (status === "REJECTED" || status === "FAILED" || status === "EXPIRED") {
    return "destructive" as const;
  }

  return "secondary" as const;
}

export async function OrderDetailPage({
  orderId,
  basePath,
}: OrderDetailPageProps) {
  if (!/^[1-9]\d*$/.test(orderId)) {
    notFound();
  }

  const order = await prisma.order.findUnique({
    where: {
      id: BigInt(orderId),
    },
    include: {
      user: {
        select: {
          name: true,
          email: true,
        },
      },
      items: {
        orderBy: {
          createdAt: "asc",
        },
      },
      payments: {
        orderBy: {
          createdAt: "desc",
        },
      },
      shipment: true,
    },
  });

  if (!order) {
    notFound();
  }

  const latestPayment = order.payments[0];
  const now = new Date();

  const canCancelOrder =
    order.status === "PENDING_PAYMENT" &&
    order.paymentDeadline > now &&
    latestPayment?.status === "UNPAID";

  return (
    <div className="space-y-6">
      <div>
        <Button
          nativeButton={false}
          render={<Link href={`${basePath}/orders`} />}
          variant="ghost"
          size="sm"
          className="-ml-3 mb-4"
        >
          <ArrowLeft className="size-4" />
          Back to Orders
        </Button>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">
              Order Details
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Complete information for order {order.orderNumber}.
            </p>
          </div>

          <Badge variant={getOrderBadgeVariant(order.status)}>
            {orderStatusLabels[order.status] ?? order.status}
          </Badge>
        </div>
      </div>

      {/* Order Information */}
      <Card className="shadow-none">
        <CardHeader>
          <CardTitle className="text-base">{order.orderNumber}</CardTitle>
          <CardDescription>
            Created on {formatDate(order.createdAt)}
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
          {order.status === "CANCELLED" && (
            <div className="flex gap-3 rounded-lg border border-destructive/30 bg-destructive/5 p-4">
              <Ban className="size-5 shrink-0 text-destructive" />
              <div>
                <p className="text-sm font-semibold">Order Cancelled</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  {order.cancellationReason || "This order has been cancelled."}
                </p>
              </div>
            </div>
          )}

          {order.status === "DELIVERED" && (
            <div className="flex gap-3 rounded-lg border p-4">
              <CheckCircle2 className="size-5 shrink-0 text-green-600" />
              <p className="text-sm font-medium">
                Order completed successfully.
              </p>
            </div>
          )}

          {order.status === "PROCESSING" && (
            <div className="flex gap-3 rounded-lg border p-4">
              <CheckCircle2 className="size-5 shrink-0 text-green-600" />
              <p className="text-sm text-muted-foreground">
                Payment successful. The order is ready for shipment processing.
              </p>
            </div>
          )}

          {canCancelOrder && (
            <div className="flex flex-col gap-3 border-t pt-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-muted-foreground">
                This order can still be cancelled.
              </p>
              <OrderCancelButton
                orderId={order.id.toString()}
                orderNumber={order.orderNumber}
              />
            </div>
          )}

          {order.status === "PENDING_PAYMENT" &&
            order.paymentDeadline <= now && (
              <p className="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-muted-foreground">
                The payment deadline has passed. The order is awaiting automatic
                expiration processing by the system.
              </p>
            )}
        </CardContent>
      </Card>

      {/* Customer Information */}
      <Card className="shadow-none">
        <CardHeader>
          <div className="flex items-center gap-2">
            <UserRound className="size-5" />
            <CardTitle className="text-base">Customer Information</CardTitle>
          </div>
        </CardHeader>

        <CardContent className="space-y-2 text-sm">
          <p className="font-semibold">{order.user.name}</p>
          <p className="text-muted-foreground">{order.user.email}</p>
        </CardContent>
      </Card>

      {/* Ordered Products */}
      <Card className="shadow-none">
        <CardHeader>
          <div className="flex items-center gap-2">
            <Package className="size-5" />
            <CardTitle className="text-base">Ordered Products</CardTitle>
          </div>
        </CardHeader>

        <CardContent>
          <div className="space-y-5">
            {order.items.map((item) => (
              <div key={item.id.toString()} className="flex gap-4">
                <div className="relative size-20 shrink-0 overflow-hidden rounded-lg bg-muted">
                  {item.productImage ? (
                    <Image
                      src={item.productImage}
                      alt={item.productName}
                      fill
                      sizes="80px"
                      className="object-cover"
                    />
                  ) : (
                    <div className="flex size-full items-center justify-center">
                      <Package className="size-6 text-muted-foreground" />
                    </div>
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold">{item.productName}</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    SKU: {item.sku}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Size: {item.sizeName} · Color: {item.colorName}
                  </p>
                  <p className="mt-2 text-sm">
                    {item.quantity} × {formatRupiah(Number(item.unitPrice))}
                  </p>
                  {Number(item.discountAmount) > 0 && (
                    <p className="text-xs text-muted-foreground">
                      Discount: {formatRupiah(Number(item.discountAmount))}
                    </p>
                  )}
                  <p className="mt-1 text-sm font-semibold">
                    {formatRupiah(Number(item.subtotal))}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Shipping Address */}
      <Card className="shadow-none">
        <CardHeader>
          <div className="flex items-center gap-2">
            <MapPin className="size-5" />
            <CardTitle className="text-base">Shipping Address</CardTitle>
          </div>
        </CardHeader>

        <CardContent>
          <p className="font-semibold">{order.recipientName}</p>
          <p className="mt-1 text-sm text-muted-foreground">
            {order.recipientPhone}
          </p>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            {order.shippingAddress}
            <br />
            {order.village}, {order.district}
            <br />
            {order.city}, {order.province} {order.postalCode}
          </p>
        </CardContent>
      </Card>

      {/* Payment Information */}
      <Card className="shadow-none">
        <CardHeader>
          <div className="flex items-center gap-2">
            <CreditCard className="size-5" />
            <CardTitle className="text-base">Payment Information</CardTitle>
          </div>
        </CardHeader>

        <CardContent>
          {order.payments.length > 0 ? (
            <div className="space-y-5">
              {order.payments.map((payment, index) => (
                <div
                  key={payment.id.toString()}
                  className="space-y-3 text-sm"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-semibold">
                      {index === 0
                        ? "Latest Payment"
                        : `Payment History ${index + 1}`}
                    </p>
                    <Badge variant={getPaymentBadgeVariant(payment.status)}>
                      {paymentStatusLabels[payment.status] ?? payment.status}
                    </Badge>
                  </div>

                  <div className="flex justify-between gap-4">
                    <span className="text-muted-foreground">Method</span>
                    <span className="text-right font-medium">
                      {paymentMethodLabels[payment.paymentMethod] ??
                        payment.paymentMethod}
                    </span>
                  </div>

                  <div className="flex justify-between gap-4">
                    <span className="text-muted-foreground">Amount</span>
                    <span className="text-right font-semibold">
                      {formatRupiah(Number(payment.amount))}
                    </span>
                  </div>

                  {payment.paidAt && (
                    <div className="flex justify-between gap-4">
                      <span className="text-muted-foreground">
                        Payment Date
                      </span>
                      <span className="text-right">
                        {formatDate(payment.paidAt)}
                      </span>
                    </div>
                  )}

                  {payment.rejectionReason && (
                    <p className="rounded-lg bg-muted p-3 text-sm text-muted-foreground">
                      Rejection reason: {payment.rejectionReason}
                    </p>
                  )}

                  {index < order.payments.length - 1 && (
                    <div className="border-b pt-2" />
                  )}
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">
              No payment information available.
            </p>
          )}

          {latestPayment?.status === "PAID" && (
            <div className="mt-4 flex gap-2 rounded-lg border border-green-600/20 bg-green-600/5 p-3">
              <CheckCircle2 className="size-4 shrink-0 text-green-600" />
              <p className="text-xs text-muted-foreground">
                Simulated payment successful. No actual money transaction has
                taken place.
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Shipping Information */}
      {order.shipment && (
        <Card className="shadow-none">
          <CardHeader>
            <div className="flex items-center gap-2">
              <Truck className="size-5" />
              <CardTitle className="text-base">
                Shipping Information
              </CardTitle>
            </div>
          </CardHeader>

          <CardContent className="space-y-3 text-sm">
            <div className="flex justify-between gap-4">
              <span className="text-muted-foreground">Courier</span>
              <span className="text-right font-medium">
                {order.shipment.courierName}
              </span>
            </div>

            <div className="flex justify-between gap-4">
              <span className="text-muted-foreground">Service</span>
              <span className="text-right font-medium">
                {order.shipment.serviceName}
              </span>
            </div>

            <div className="flex justify-between gap-4">
              <span className="text-muted-foreground">Status</span>
              <Badge variant="secondary">
                {shipmentStatusLabels[order.shipment.status] ??
                  order.shipment.status}
              </Badge>
            </div>

            {order.shipment.trackingNumber && (
              <div className="flex justify-between gap-4">
                <span className="text-muted-foreground">Tracking Number</span>
                <span className="text-right font-semibold">
                  {order.shipment.trackingNumber}
                </span>
              </div>
            )}

            {order.shipment.shippedAt && (
              <div className="flex justify-between gap-4">
                <span className="text-muted-foreground">Shipped At</span>
                <span className="text-right">
                  {formatDate(order.shipment.shippedAt)}
                </span>
              </div>
            )}

            {order.shipment.deliveredAt && (
              <div className="flex justify-between gap-4">
                <span className="text-muted-foreground">Delivered At</span>
                <span className="text-right">
                  {formatDate(order.shipment.deliveredAt)}
                </span>
              </div>
            )}

            <div className="border-t pt-4">
              <ShipmentActions
                orderId={order.id.toString()}
                orderStatus={order.status}
                paymentStatus={latestPayment?.status}
                shipmentStatus={order.shipment.status}
                trackingNumber={order.shipment.trackingNumber}
              />
            </div>
          </CardContent>
        </Card>
      )}

      {/* Payment Summary */}
      <Card className="shadow-none">
        <CardHeader>
          <div className="flex items-center gap-2">
            <CalendarClock className="size-5" />
            <CardTitle className="text-base">Payment Summary</CardTitle>
          </div>
        </CardHeader>

        <CardContent className="space-y-3 text-sm">
          <div className="flex justify-between gap-4">
            <span className="text-muted-foreground">Subtotal</span>
            <span>{formatRupiah(Number(order.subtotal))}</span>
          </div>

          {Number(order.productDiscountTotal) > 0 && (
            <div className="flex justify-between gap-4">
              <span className="text-muted-foreground">Product Discount</span>
              <span>
                -{formatRupiah(Number(order.productDiscountTotal))}
              </span>
            </div>
          )}

          {Number(order.voucherDiscountTotal) > 0 && (
            <div className="flex justify-between gap-4">
              <span className="text-muted-foreground">Voucher Discount</span>
              <span>
                -{formatRupiah(Number(order.voucherDiscountTotal))}
              </span>
            </div>
          )}

          <div className="flex justify-between gap-4">
            <span className="text-muted-foreground">Shipping Cost</span>
            <span>{formatRupiah(Number(order.shippingCost))}</span>
          </div>

          <div className="flex justify-between gap-4 border-t pt-4 text-base font-bold">
            <span>Grand Total</span>
            <span>{formatRupiah(Number(order.grandTotal))}</span>
          </div>

          <div className="border-t pt-4 text-xs text-muted-foreground">
            Payment Deadline: {formatDate(order.paymentDeadline)}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
