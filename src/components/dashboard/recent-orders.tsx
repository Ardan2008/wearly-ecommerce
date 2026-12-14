import Link from "next/link";
import { ClipboardList, Package } from "lucide-react";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { prisma } from "@/lib/prisma";

type RecentOrdersProps = {
  basePath: "/owner" | "/admin";
  limit?: number;
};

const orderStatusLabels: Record<string, string> = {
  PENDING_PAYMENT: "Menunggu Pembayaran",
  AWAITING_CONFIRMATION: "Menunggu Konfirmasi",
  PROCESSING: "Diproses",
  SHIPPED: "Dikirim",
  DELIVERED: "Selesai",
  CANCELLED: "Dibatalkan",
  REFUNDED: "Dikembalikan",
};

const paymentStatusLabels: Record<string, string> = {
  UNPAID: "Belum Dibayar",
  PENDING: "Menunggu Pembayaran",
  PENDING_VERIFICATION: "Menunggu Verifikasi",
  PAID: "Lunas",
  REJECTED: "Ditolak",
  FAILED: "Gagal",
  EXPIRED: "Kedaluwarsa",
  REFUNDED: "Dikembalikan",
};

function formatRupiah(value: number) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value);
}

function formatDate(value: Date) {
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(value);
}

export async function RecentOrders({
  basePath,
  limit = 5,
}: RecentOrdersProps) {
  const orders = await prisma.order.findMany({
    take: limit,
    orderBy: {
      createdAt: "desc",
    },
    select: {
      id: true,
      orderNumber: true,
      recipientName: true,
      grandTotal: true,
      status: true,
      createdAt: true,
      payments: {
        orderBy: {
          createdAt: "desc",
        },
        take: 1,
        select: {
          status: true,
        },
      },
    },
  });

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-3">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted">
            <Package className="size-4 text-muted-foreground" />
          </div>

          <div className="space-y-1">
            <CardTitle>Pesanan Terbaru</CardTitle>
            <CardDescription>
              Daftar pesanan terbaru dari pelanggan WEARLY.
            </CardDescription>
          </div>
        </div>
      </CardHeader>

      <CardContent>
        {orders.length === 0 ? (
          <div className="flex min-h-40 flex-col items-center justify-center rounded-lg border border-dashed px-5 py-8 text-center">
            <div className="mb-3 flex size-11 items-center justify-center rounded-full bg-muted">
              <ClipboardList className="size-5 text-muted-foreground" />
            </div>

            <p className="text-sm font-medium">
              Belum ada data pesanan
            </p>

            <p className="mt-1 max-w-sm text-xs text-muted-foreground">
              Pesanan terbaru akan ditampilkan setelah pelanggan
              melakukan pemesanan.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {orders.map((order) => {
              const paymentStatus = order.payments[0]?.status;

              return (
                <div
                  key={order.id.toString()}
                  className="flex flex-col gap-3 rounded-lg border p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0 space-y-1">
                    <p className="truncate text-sm font-semibold">
                      {order.orderNumber}
                    </p>

                    <p className="text-sm text-muted-foreground">
                      {order.recipientName}
                    </p>

                    <p className="text-xs text-muted-foreground">
                      {formatDate(order.createdAt)}
                    </p>
                  </div>

                  <div className="flex flex-col gap-2 sm:items-end">
                    <p className="text-sm font-semibold">
                      {formatRupiah(Number(order.grandTotal))}
                    </p>

                    <div className="flex flex-wrap gap-2">
                      <Badge variant="outline">
                        {orderStatusLabels[order.status] ?? order.status}
                      </Badge>

                      {paymentStatus && (
                        <Badge variant="secondary">
                          {paymentStatusLabels[paymentStatus] ??
                            paymentStatus}
                        </Badge>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <div className="mt-4 flex justify-end">
          <Link
            href={`${basePath}/orders`}
            className="text-sm font-medium text-primary hover:underline"
          >
            Lihat semua pesanan
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}
