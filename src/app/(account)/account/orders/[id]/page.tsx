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
  Info,
} from "lucide-react";

import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth-guard";
import { expireOverdueOrdersForCustomer } from "@/lib/services/orderExpirationService";

import { PaymentProofUpload } from "@/components/checkout/payment-proof-upload";
import { ReviewForm } from "@/components/store/review-form";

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
  PENDING: "Menunggu Pembayaran",
  PENDING_VERIFICATION: "Menunggu Verifikasi",
  PAID: "Sudah Dibayar",
  REJECTED: "Pembayaran Ditolak",
  FAILED: "Gagal",
  EXPIRED: "Kedaluwarsa",
  REFUNDED: "Dikembalikan",
};

const paymentMethodLabels: Record<string, string> = {
  QRIS_SIMULATION: "QRIS (Simulasi)",
  BANK_TRANSFER_SIMULATION: "Transfer Bank (Simulasi)",
  E_WALLET_SIMULATION: "E-Wallet (Simulasi)",
  SIMULATION: "Pembayaran Simulasi",
  BANK_TRANSFER: "Transfer Bank",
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
  const customerId = BigInt(session.user.id);
  const { id } = await params;

  if (!/^[1-9]\d*$/.test(id)) {
    notFound();
  }

  // Proses pesanan Customer yang sudah melewati batas pembayaran.
  await expireOverdueOrdersForCustomer(customerId);

  // Ambil detail pesanan setelah pemeriksaan kedaluwarsa.
  const order = await prisma.order.findFirst({
    where: {
      id: BigInt(id),
      userId: customerId,
    },
    include: {
      items: {
        include: {
          variant: {
            select: {
              productId: true,
            },
          },
        },
      },
      payments: {
        orderBy: {
          createdAt: "desc",
        },
      },
      shipment: {
        include: {
          events: {
            orderBy: {
              createdAt: "asc",
            },
          },
        },
      },
    },
  });

  if (!order) {
    notFound();
  }


  const canReviewOrder =
    order.status === "DELIVERED" &&
    order.shipment?.status === "DELIVERED";

  const productIds = [
    ...new Set(
      order.items.flatMap((item) =>
        item.variant ? [item.variant.productId] : [],
      ),
    ),
  ];

  const customerReviews =
    productIds.length > 0
      ? await prisma.review.findMany({
          where: {
            userId: customerId,
            productId: {
              in: productIds,
            },
          },
          select: {
            id: true,
            productId: true,
            rating: true,
            comment: true,
            media: {
              orderBy: {
                createdAt: "asc",
              },
              select: {
                id: true,
                type: true,
                url: true,
                format: true,
                bytes: true,
              },
            },
          },
        })
      : [];

  const reviewsByProductId = new Map(
    customerReviews.map((review) => [
      review.productId.toString(),
      review,
    ]),
  );

  const latestPayment = order.payments[0];
  const now = new Date();

  const canSimulatePayment =
    latestPayment !== undefined &&
    order.status === "PENDING_PAYMENT" &&
    order.paymentDeadline > now &&
    latestPayment.status === "UNPAID";

  const paymentDeadlinePassed = order.paymentDeadline <= now;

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
        {/* Informasi dan status pesanan */}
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
            ) : order.status === "PROCESSING" ? (
              <div className="flex gap-3 rounded-lg border p-4">
                <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-green-600" />
                <div>
                  <p className="text-sm font-semibold">
                    Pembayaran Berhasil
                  </p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Pembayaran telah berhasil disimulasikan. Pesanan
                    sedang diproses oleh WEARLY.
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

        {/* Produk pesanan */}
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

                    {canReviewOrder && item.variant && (
                      <ReviewForm
                        orderItemId={item.id.toString()}
                        initialReviewId={
                          reviewsByProductId.get(
                            item.variant.productId.toString(),
                          )?.id.toString()
                        }
                        initialMedia={
                          reviewsByProductId.get(
                            item.variant.productId.toString(),
                          )?.media.map((media) => ({
                            ...media,
                            id: media.id.toString(),
                          })) ?? []
                        }
                        initialRating={
                          reviewsByProductId.get(
                            item.variant.productId.toString(),
                          )?.rating ?? 5
                        }
                        initialComment={
                          reviewsByProductId.get(
                            item.variant.productId.toString(),
                          )?.comment ?? ""
                        }
                      />
                    )}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Alamat pengiriman */}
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

        {/* Informasi pembayaran */}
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
              <div className="space-y-4 text-sm">
                <div className="flex justify-between gap-4">
                  <span className="text-muted-foreground">
                    Metode Pembayaran
                  </span>
                  <span className="text-right font-medium">
                    {paymentMethodLabels[latestPayment.paymentMethod] ??
                      latestPayment.paymentMethod}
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

                <div className="flex justify-between gap-4">
                  <span className="text-muted-foreground">
                    Nominal Pembayaran
                  </span>
                  <span className="text-right font-semibold">
                    {formatRupiah(Number(latestPayment.amount))}
                  </span>
                </div>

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

                {latestPayment.status === "PAID" && (
                  <div className="flex gap-2 rounded-lg border border-green-600/20 bg-green-600/5 p-3">
                    <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-green-600" />
                    <p className="text-xs leading-relaxed text-muted-foreground">
                      Pembayaran simulasi berhasil. Tidak ada transaksi
                      uang sungguhan.
                    </p>
                  </div>
                )}

                {canSimulatePayment && (
                  <div className="mt-5 space-y-4 border-t pt-5">
                    <div className="rounded-lg bg-muted/50 p-3">
                      <p className="text-sm font-medium">
                        Total yang harus dibayar
                      </p>
                      <p className="mt-1 text-lg font-bold">
                        {formatRupiah(Number(order.grandTotal))}
                      </p>
                      <p className="mt-2 text-xs text-muted-foreground">
                        Batas pembayaran:{" "}
                        {formatDate(order.paymentDeadline)}
                      </p>
                    </div>

                    <PaymentProofUpload
                      orderId={order.id.toString()}
                      initialPaymentMethod={latestPayment.paymentMethod}
                    />
                  </div>
                )}

                {order.status === "PENDING_PAYMENT" &&
                  paymentDeadlinePassed && (
                    <div className="flex gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3">
                      <Info className="mt-0.5 size-4 shrink-0 text-destructive" />
                      <p className="text-xs leading-relaxed text-muted-foreground">
                        Batas pembayaran telah berakhir. Pembayaran
                        simulasi tidak tersedia untuk pesanan ini.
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

        {/* Informasi pengiriman */}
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

              <div className="mt-6 border-t pt-5">
                <h3 className="mb-4 text-sm font-semibold">
                  Riwayat Pengiriman
                </h3>

                {order.shipment.events.length > 0 ? (
                  <div className="space-y-0">
                    {order.shipment.events.map((event, index) => (
                      <div
                        key={event.id.toString()}
                        className="relative flex gap-3 pb-5 last:pb-0"
                      >
                        <div className="relative flex flex-col items-center">
                          <div className="z-10 flex size-8 shrink-0 items-center justify-center rounded-full border bg-background">
                            {event.status === "DELIVERED" ? (
                              <CheckCircle2 className="size-4 text-green-600" />
                            ) : (
                              <Clock className="size-4 text-muted-foreground" />
                            )}
                          </div>

                          {index !== order.shipment!.events.length - 1 && (
                            <div className="absolute top-8 h-full w-px bg-border" />
                          )}
                        </div>

                        <div className="min-w-0 flex-1 pt-1">
                          <p className="text-sm font-semibold">
                            {shipmentStatusLabels[event.status] ??
                              event.status}
                          </p>

                          {event.description && (
                            <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                              {event.description}
                            </p>
                          )}

                          <p className="mt-2 text-xs text-muted-foreground">
                            {formatDate(event.createdAt)}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="flex gap-3">
                    <div className="flex size-8 shrink-0 items-center justify-center rounded-full border bg-background">
                      {order.shipment.status === "DELIVERED" ? (
                        <CheckCircle2 className="size-4 text-green-600" />
                      ) : (
                        <Clock className="size-4 text-muted-foreground" />
                      )}
                    </div>

                    <div className="min-w-0 flex-1 pt-1">
                      <p className="text-sm font-semibold">
                        {shipmentStatusLabels[order.shipment.status] ??
                          order.shipment.status}
                      </p>

                      <p className="mt-1 text-sm text-muted-foreground">
                        Riwayat detail belum tersedia untuk status pengiriman ini.
                      </p>

                      <p className="mt-2 text-xs text-muted-foreground">
                        {formatDate(
                          order.shipment.status === "DELIVERED"
                            ? order.shipment.deliveredAt ??
                                order.shipment.updatedAt
                            : order.shipment.status === "SHIPPED"
                              ? order.shipment.shippedAt ??
                                  order.shipment.updatedAt
                              : order.shipment.status === "PENDING"
                                ? order.shipment.createdAt
                                : order.shipment.updatedAt,
                        )}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        )}
        {/* Rincian pembayaran */}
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
