import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  CalendarClock,
  CheckCircle2,
  CreditCard,
  ShoppingBag,
  UserRound,
} from "lucide-react";

import { prisma } from "@/lib/prisma";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

type PaymentDetailPageProps = {
  paymentId: string;
  basePath: "/owner" | "/admin";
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

const orderStatusLabels: Record<string, string> = {
  PENDING_PAYMENT: "Pending Payment",
  AWAITING_CONFIRMATION: "Awaiting Confirmation",
  PROCESSING: "Processing",
  SHIPPED: "Shipped",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
  REFUNDED: "Refunded",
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

function getPaymentBadgeVariant(status: string) {
  if (status === "PAID") return "default" as const;

  if (
    status === "REJECTED" ||
    status === "FAILED" ||
    status === "EXPIRED"
  ) {
    return "destructive" as const;
  }

  return "secondary" as const;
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

export async function PaymentDetailPage({
  paymentId,
  basePath,
}: PaymentDetailPageProps) {
  if (!/^[1-9]\d*$/.test(paymentId)) {
    notFound();
  }

  const payment = await prisma.payment.findUnique({
    where: {
      id: BigInt(paymentId),
    },
    include: {
      order: {
        include: {
          user: {
            select: {
              name: true,
              email: true,
            },
          },
          payments: {
            orderBy: {
              createdAt: "desc",
            },
          },
        },
      },
    },
  });

  if (!payment) {
    notFound();
  }

  const order = payment.order;

  return (
    <div className="space-y-6">
      <div>
        <Button
          nativeButton={false}
          render={<Link href={`${basePath}/payments`} />}
          variant="ghost"
          size="sm"
          className="-ml-3 mb-4"
        >
          <ArrowLeft className="size-4" />
          Back to Payments
        </Button>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">
              Payment Details
            </h1>

            <p className="mt-1 text-sm text-muted-foreground">
              Complete information for payment #{payment.id.toString()}.
            </p>
          </div>

          <Badge variant={getPaymentBadgeVariant(payment.status)}>
            {paymentStatusLabels[payment.status] ?? payment.status}
          </Badge>
        </div>
      </div>

      {/* Payment Information */}
      <Card className="shadow-none">
        <CardHeader>
          <div className="flex items-center gap-2">
            <CreditCard className="size-5" />
            <CardTitle className="text-base">
              Payment Information
            </CardTitle>
          </div>

          <CardDescription>
            Transaction details and payment status.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4 text-sm">
          <div className="flex justify-between gap-4">
            <span className="text-muted-foreground">Payment ID</span>
            <span className="text-right font-medium">
              #{payment.id.toString()}
            </span>
          </div>

          <div className="flex justify-between gap-4">
            <span className="text-muted-foreground">Payment Method</span>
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

          <div className="flex justify-between gap-4">
            <span className="text-muted-foreground">Payment Status</span>
            <Badge variant={getPaymentBadgeVariant(payment.status)}>
              {paymentStatusLabels[payment.status] ?? payment.status}
            </Badge>
          </div>

          <div className="flex justify-between gap-4">
            <span className="text-muted-foreground">Payment Date</span>
            <span className="text-right">
              {formatDate(payment.paidAt ?? payment.createdAt)}
            </span>
          </div>

          <div className="flex justify-between gap-4">
            <span className="text-muted-foreground">Created At</span>
            <span className="text-right">
              {formatDate(payment.createdAt)}
            </span>
          </div>

          {payment.rejectionReason && (
            <div className="rounded-lg bg-muted p-3">
              <p className="font-medium">Rejection Reason</p>
              <p className="mt-1 text-muted-foreground">
                {payment.rejectionReason}
              </p>
            </div>
          )}

          {payment.status === "PAID" && (
            <div className="flex gap-3 rounded-lg border border-green-600/20 bg-green-600/5 p-4">
              <CheckCircle2 className="size-5 shrink-0 text-green-600" />
              <div>
                <p className="text-sm font-semibold">
                  Payment Successful
                </p>
                <p className="mt-1 text-sm text-muted-foreground">
                  This is a simulated payment. No actual money transaction
                  has taken place.
                </p>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Order Information */}
      <Card className="shadow-none">
        <CardHeader>
          <div className="flex items-center gap-2">
            <ShoppingBag className="size-5" />
            <CardTitle className="text-base">
              Order Information
            </CardTitle>
          </div>
        </CardHeader>

        <CardContent className="space-y-4 text-sm">
          <div className="flex justify-between gap-4">
            <span className="text-muted-foreground">Order Number</span>
            <span className="text-right font-semibold">
              {order.orderNumber}
            </span>
          </div>

          <div className="flex justify-between gap-4">
            <span className="text-muted-foreground">Order Status</span>
            <Badge variant={getOrderBadgeVariant(order.status)}>
              {orderStatusLabels[order.status] ?? order.status}
            </Badge>
          </div>

          <div className="flex justify-between gap-4">
            <span className="text-muted-foreground">Order Total</span>
            <span className="text-right font-semibold">
              {formatRupiah(Number(order.grandTotal))}
            </span>
          </div>

          <div className="flex justify-between gap-4">
            <span className="text-muted-foreground">Order Date</span>
            <span className="text-right">
              {formatDate(order.createdAt)}
            </span>
          </div>

          <div className="flex justify-between gap-4">
            <span className="text-muted-foreground">Payment Deadline</span>
            <span className="text-right">
              {formatDate(order.paymentDeadline)}
            </span>
          </div>

          <div className="border-t pt-4">
            <Button
              nativeButton={false}
              render={
                <Link href={`${basePath}/orders/${order.id.toString()}`} />
              }
              variant="outline"
              size="sm"
            >
              View Order Details
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Customer Information */}
      <Card className="shadow-none">
        <CardHeader>
          <div className="flex items-center gap-2">
            <UserRound className="size-5" />
            <CardTitle className="text-base">
              Customer Information
            </CardTitle>
          </div>
        </CardHeader>

        <CardContent className="space-y-2 text-sm">
          <p className="font-semibold">{order.user.name}</p>
          <p className="text-muted-foreground">{order.user.email}</p>
        </CardContent>
      </Card>

      {/* Payment History */}
      <Card className="shadow-none">
        <CardHeader>
          <div className="flex items-center gap-2">
            <CalendarClock className="size-5" />
            <CardTitle className="text-base">
              Payment History
            </CardTitle>
          </div>

          <CardDescription>
            All payment records associated with this order.
          </CardDescription>
        </CardHeader>

        <CardContent>
          {order.payments.length > 0 ? (
            <div className="space-y-5">
              {order.payments.map((historyPayment, index) => (
                <div
                  key={historyPayment.id.toString()}
                  className="space-y-3 text-sm"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-semibold">
                      {index === 0
                        ? "Latest Payment"
                        : `Payment History ${index + 1}`}
                    </p>

                    <Badge
                      variant={getPaymentBadgeVariant(historyPayment.status)}
                    >
                      {paymentStatusLabels[historyPayment.status] ??
                        historyPayment.status}
                    </Badge>
                  </div>

                  <div className="flex justify-between gap-4">
                    <span className="text-muted-foreground">Payment ID</span>
                    <span className="text-right">
                      #{historyPayment.id.toString()}
                    </span>
                  </div>

                  <div className="flex justify-between gap-4">
                    <span className="text-muted-foreground">Method</span>
                    <span className="text-right">
                      {paymentMethodLabels[historyPayment.paymentMethod] ??
                        historyPayment.paymentMethod}
                    </span>
                  </div>

                  <div className="flex justify-between gap-4">
                    <span className="text-muted-foreground">Amount</span>
                    <span className="text-right font-medium">
                      {formatRupiah(Number(historyPayment.amount))}
                    </span>
                  </div>

                  <div className="flex justify-between gap-4">
                    <span className="text-muted-foreground">Payment Date</span>
                    <span className="text-right">
                      {formatDate(
                        historyPayment.paidAt ?? historyPayment.createdAt,
                      )}
                    </span>
                  </div>

                  {historyPayment.rejectionReason && (
                    <p className="rounded-lg bg-muted p-3 text-muted-foreground">
                      Rejection reason: {historyPayment.rejectionReason}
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
              No payment history available.
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
