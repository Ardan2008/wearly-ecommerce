import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, PackageSearch } from "lucide-react";

import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth-guard";
import { expireOverdueOrdersForCustomer } from "@/lib/services/orderExpirationService";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

const orderStatusLabels: Record<string, string> = {
  PENDING_PAYMENT: "Menunggu Pembayaran",
  AWAITING_CONFIRMATION: "Menunggu Konfirmasi",
  PROCESSING: "Sedang Diproses",
  SHIPPED: "Dalam Pengiriman",
  DELIVERED: "Selesai",
  CANCELLED: "Dibatalkan",
  REFUNDED: "Dikembalikan",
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
  }).format(date);
}

export default async function OrdersPage() {
  const session = await requireRole("CUSTOMER");
  const customerId = BigInt(session.user.id);

  // Proses pesanan yang sudah melewati batas pembayaran.
  await expireOverdueOrdersForCustomer(customerId);

  // Ambil daftar pesanan setelah pemeriksaan kedaluwarsa.
  const orders = await prisma.order.findMany({
    where: {
      userId: customerId,
    },
    include: {
      items: true,
    },
    orderBy: {
      createdAt: "desc",
    },
  });

  return (
    <main className="mx-auto min-h-[calc(100vh-4rem)] w-full max-w-4xl px-4 py-10 sm:px-6">
      <div className="mb-8">
        <Button
          nativeButton={false}
          render={<Link href="/account" />}
          variant="ghost"
          size="sm"
          className="-ml-3 mb-4"
        >
          <ArrowLeft className="size-4" />
          Kembali ke Akun Saya
        </Button>

        <h1 className="text-2xl font-bold tracking-tight">
          Pesanan Saya
        </h1>

        <p className="mt-1 text-sm text-muted-foreground">
          Lihat riwayat dan pantau status pesanan WEARLY kamu.
        </p>
      </div>

      {orders.length === 0 ? (
        <Card className="shadow-none">
          <CardContent className="flex flex-col items-center justify-center px-6 py-16 text-center">
            <div className="mb-4 flex size-14 items-center justify-center rounded-full bg-muted">
              <PackageSearch className="size-7 text-muted-foreground" />
            </div>

            <h2 className="text-lg font-semibold">
              Belum Ada Pesanan
            </h2>

            <p className="mt-2 max-w-sm text-sm text-muted-foreground">
              Kamu belum memiliki riwayat pesanan. Yuk, temukan produk
              fashion favoritmu di WEARLY.
            </p>

            <Button
              nativeButton={false}
              render={<Link href="/" />}
              className="mt-6"
            >
              Mulai Belanja
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => (
            <Card key={order.id.toString()} className="shadow-none">
              <CardHeader className="gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <CardTitle className="text-base">
                    {order.orderNumber}
                  </CardTitle>
                  <CardDescription className="mt-1">
                    {formatDate(order.createdAt)}
                  </CardDescription>
                </div>

                <span className="w-fit rounded-full bg-muted px-3 py-1 text-xs font-medium">
                  {orderStatusLabels[order.status] ?? order.status}
                </span>
              </CardHeader>

              <CardContent>
                <div className="space-y-4">
                  {order.items.map((item) => (
                    <div
                      key={item.id.toString()}
                      className="flex gap-4"
                    >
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
                            <PackageSearch className="size-6 text-muted-foreground" />
                          </div>
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <p className="line-clamp-2 text-sm font-medium">
                          {item.productName}
                        </p>

                        <p className="mt-1 text-xs text-muted-foreground">
                          {item.sizeName} / {item.colorName} ·{" "}
                          {item.quantity} item
                        </p>

                        <p className="mt-2 text-sm font-semibold">
                          {formatRupiah(Number(item.subtotal))}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="mt-5 flex flex-col gap-3 border-t pt-4 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="text-xs text-muted-foreground">
                      Total Pesanan
                    </p>
                    <p className="mt-1 text-base font-bold">
                      {formatRupiah(Number(order.grandTotal))}
                    </p>
                  </div>

                  <Button
                    nativeButton={false}
                    render={
                      <Link href={`/account/orders/${order.id.toString()}`} />
                    }
                    variant="outline"
                    size="sm"
                  >
                    Lihat Detail
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </main>
  );
}
