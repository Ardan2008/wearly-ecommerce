import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  Package,
  MapPin,
  CreditCard,
  Truck,
  Clock,
  CheckCircle2,
  XCircle,
} from "lucide-react";

import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth-guard";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

type OrderDetailPageProps = {
  params: Promise<{ id: string }>;
};

const orderStatusLabels: Record<string, string> = {
  PENDING_PAYMENT: "Menunggu Pembayaran",
  AWAITING_CONFIRMATION: "Menunggu Konfirmasi",
  PROCESSING: "Sedang Diproses",
  SHIPPED: "Dalam Pengiriman",
  DELIVERED: "Selesai",
  CANCELLED: "Dibatalkan",
  REFUNDED: "Dikembalikan",
};

const paymentStatusLabels: Record<string, string> = {
  UNPAID: "Belum Dibayar",
  PENDING_VERIFICATION: "Menunggu Verifikasi",
  PAID: "Sudah Dibayar",
  REJECTED: "Pembayaran Ditolak",
  EXPIRED: "Kedaluwarsa",
  REFUNDED: "Dikembalikan",
};

const shipmentStatusLabels: Record<string, string> = {
  PENDING: "Menunggu Pengiriman",
  SHIPPED: "Telah Dikirim",
  IN_TRANSIT: "Dalam Perjalanan",
  DELIVERED: "Telah Diterima",
  FAILED: "Pengiriman Gagal",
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

export default async function OrderDetailPage({
  params,
}: OrderDetailPageProps) {
  const session = await requireRole("CUSTOMER");
  const { id } = await params;

  if (!/^[1-9]\d*$/.test(id)) {
    notFound();
  }

  const order = await prisma.order.findFirst({
    where: {
      id: BigInt(id),
      userId: BigInt(session.user.id),
    },
    include: {
      items: true,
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

  return (
    <main className="mx-auto min-h-[calc(100vh-4rem)] w-full max-w-4xl px-4 py-10 sm:px-6">
      <div className="mb-8">
        <Button
          nativeButton={false}
          render={<Link href="/account/orders" />}
          variant="ghost"
          size="sm"
          className="-ml-3 mb-4"
        >
          <ArrowLeft className="size-4" />
          Kembali ke Pesanan
        </Button>

        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Detail Pesanan
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Informasi lengkap pesanan WEARLY kamu.
          </p>
        </div>
      </div>

      <div className="space-y-6">
        <Card className="shadow-none">
          <CardHeader>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <CardTitle className="text-lg">
                  {order.orderNumber}
                </CardTitle>
                <CardDescription className="mt-1">
                  Dibuat pada {formatDate(order.createdAt)}
                </CardDescription>
              </div>

              <span className="w-fit rounded-full bg-muted px-3 py-1 text-xs font-medium">
                {orderStatusLabels[order.status] ?? order.status}
              </span>
            </div>
          </CardHeader>

          <CardContent>
            {order.status === "CANCELLED" ? (
              <div className="flex gap-3 rounded-lg border border-destructive/30 bg-destructive/5 p-4">
                <XCircle className="mt-0.5 size-5 shrink-0 text-destructive" />
                <div>
                  <p className="text-sm font-semibold">
                    Pesanan Dibatalkan
                  </p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {order.cancellationReason ||
                      "Pesanan ini telah dibatalkan."}
                  </p>
                </div>
              </div>
            ) : order.status === "DELIVERED" ? (
              <div className="flex gap-3 rounded-lg border p-4">
                <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-green-600" />
                <div>
                  <p className="text-sm font-semibold">
                    Pesanan Selesai
                  </p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Pesanan telah diterima.
                  </p>
                </div>
              </div>
            ) : (
              <div className="flex gap-3 rounded-lg border p-4">
                <Clock className="mt-0.5 size-5 shrink-0 text-muted-foreground" />
                <div>
                  <p className="text-sm font-semibold">
                    Status Pesanan
                  </p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {orderStatusLabels[order.status] ?? order.status}
                  </p>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="shadow-none">
          <CardHeader>
            <div className="flex items-center gap-2">
              <Package className="size-5" />
              <CardTitle className="text-base">
                Produk Pesanan
              </CardTitle>
            </div>
          </CardHeader>

          <CardContent>
            <div className="space-y-5">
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
                        <Package className="size-6 text-muted-foreground" />
                      </div>
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold">
                      {item.productName}
                    </p>

                    <p className="mt-1 text-xs text-muted-foreground">
                      SKU: {item.sku}
                    </p>

                    <p className="text-xs text-muted-foreground">
                      Ukuran: {item.sizeName} · Warna: {item.colorName}
                    </p>

                    <p className="mt-2 text-sm">
                      {item.quantity} × {formatRupiah(Number(item.unitPrice))}
                    </p>

                    <p className="mt-1 text-sm font-semibold">
                      {formatRupiah(Number(item.subtotal))}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-none">
          <CardHeader>
            <div className="flex items-center gap-2">
              <MapPin className="size-5" />
              <CardTitle className="text-base">
                Alamat Pengiriman
              </CardTitle>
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

        <Card className="shadow-none">
          <CardHeader>
            <div className="flex items-center gap-2">
              <CreditCard className="size-5" />
              <CardTitle className="text-base">
                Informasi Pembayaran
              </CardTitle>
            </div>
          </CardHeader>

          <CardContent>
            {latestPayment ? (
              <div className="space-y-3 text-sm">
                <div className="flex justify-between gap-4">
                  <span className="text-muted-foreground">
                    Metode Pembayaran
                  </span>
                  <span className="text-right font-medium">
                    {latestPayment.paymentMethod}
                  </span>
                </div>

                <div className="flex justify-between gap-4">
                  <span className="text-muted-foreground">
                    Status Pembayaran
                  </span>
                  <span className="text-right font-medium">
                    {paymentStatusLabels[latestPayment.status] ??
                      latestPayment.status}
                  </span>
                </div>

                {latestPayment.bankName && (
                  <div className="flex justify-between gap-4">
                    <span className="text-muted-foreground">Bank</span>
                    <span className="text-right font-medium">
                      {latestPayment.bankName}
                    </span>
                  </div>
                )}

                {latestPayment.accountName && (
                  <div className="flex justify-between gap-4">
                    <span className="text-muted-foreground">
                      Nama Pengirim
                    </span>
                    <span className="text-right font-medium">
                      {latestPayment.accountName}
                    </span>
                  </div>
                )}

                {latestPayment.paidAt && (
                  <div className="flex justify-between gap-4">
                    <span className="text-muted-foreground">
                      Waktu Pembayaran
                    </span>
                    <span className="text-right font-medium">
                      {formatDate(latestPayment.paidAt)}
                    </span>
                  </div>
                )}

                {latestPayment.rejectionReason && (
                  <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-3">
                    <p className="font-medium text-destructive">
                      Alasan Penolakan
                    </p>
                    <p className="mt-1 text-muted-foreground">
                      {latestPayment.rejectionReason}
                    </p>
                  </div>
                )}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">
                Belum ada informasi pembayaran.
              </p>
            )}
          </CardContent>
        </Card>

        {order.shipment && (
          <Card className="shadow-none">
            <CardHeader>
              <div className="flex items-center gap-2">
                <Truck className="size-5" />
                <CardTitle className="text-base">
                  Informasi Pengiriman
                </CardTitle>
              </div>
            </CardHeader>

            <CardContent>
              <div className="space-y-3 text-sm">
                <div className="flex justify-between gap-4">
                  <span className="text-muted-foreground">Kurir</span>
                  <span className="text-right font-medium">
                    {order.shipment.courierName}
                  </span>
                </div>

                <div className="flex justify-between gap-4">
                  <span className="text-muted-foreground">Layanan</span>
                  <span className="text-right font-medium">
                    {order.shipment.serviceName}
                  </span>
                </div>

                <div className="flex justify-between gap-4">
                  <span className="text-muted-foreground">
                    Status Pengiriman
                  </span>
                  <span className="text-right font-medium">
                    {shipmentStatusLabels[order.shipment.status] ??
                      order.shipment.status}
                  </span>
                </div>

                {order.shipment.trackingNumber && (
                  <div className="flex justify-between gap-4">
                    <span className="text-muted-foreground">
                      Nomor Resi
                    </span>
                    <span className="text-right font-semibold">
                      {order.shipment.trackingNumber}
                    </span>
                  </div>
                )}

                {order.shipment.shippedAt && (
                  <div className="flex justify-between gap-4">
                    <span className="text-muted-foreground">
                      Tanggal Pengiriman
                    </span>
                    <span className="text-right font-medium">
                      {formatDate(order.shipment.shippedAt)}
                    </span>
                  </div>
                )}

                {order.shipment.deliveredAt && (
                  <div className="flex justify-between gap-4">
                    <span className="text-muted-foreground">
                      Tanggal Diterima
                    </span>
                    <span className="text-right font-medium">
                      {formatDate(order.shipment.deliveredAt)}
                    </span>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        )}

        <Card className="shadow-none">
          <CardHeader>
            <CardTitle className="text-base">
              Rincian Pembayaran
            </CardTitle>
          </CardHeader>

          <CardContent>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between gap-4">
                <span className="text-muted-foreground">Subtotal</span>
                <span>{formatRupiah(Number(order.subtotal))}</span>
              </div>

              {Number(order.productDiscountTotal) > 0 && (
                <div className="flex justify-between gap-4">
                  <span className="text-muted-foreground">
                    Diskon Produk
                  </span>
                  <span>
                    -{formatRupiah(Number(order.productDiscountTotal))}
                  </span>
                </div>
              )}

              {Number(order.voucherDiscountTotal) > 0 && (
                <div className="flex justify-between gap-4">
                  <span className="text-muted-foreground">
                    Diskon Voucher
                  </span>
                  <span>
                    -{formatRupiah(Number(order.voucherDiscountTotal))}
                  </span>
                </div>
              )}

              <div className="flex justify-between gap-4">
                <span className="text-muted-foreground">
                  Ongkos Kirim
                </span>
                <span>{formatRupiah(Number(order.shippingCost))}</span>
              </div>

              <div className="flex justify-between gap-4 border-t pt-4 text-base font-bold">
                <span>Total Pembayaran</span>
                <span>{formatRupiah(Number(order.grandTotal))}</span>
              </div>

              <div className="border-t pt-4 text-xs text-muted-foreground">
                Batas pembayaran: {formatDate(order.paymentDeadline)}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
