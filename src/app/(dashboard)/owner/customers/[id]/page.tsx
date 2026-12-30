import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, MapPin, ShoppingBag, UserRound } from "lucide-react";

import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth-guard";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

import { CustomerStatusButton } from "./customer-status-button";

type CustomerDetailPageProps = {
  params: Promise<{ id: string }>;
};

export default async function CustomerDetailPage({
  params,
}: CustomerDetailPageProps) {
  await requireRole("OWNER");

  const { id } = await params;

  if (!/^[1-9]\d*$/.test(id)) {
    notFound();
  }

  const customerId = BigInt(id);

  const customer = await prisma.user.findFirst({
    where: {
      id: customerId,
      role: { name: "CUSTOMER" },
    },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      status: true,
      createdAt: true,
      updatedAt: true,
      customerProfile: {
        select: {
          gender: true,
          birthDate: true,
        },
      },
      addresses: {
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          recipientName: true,
          phone: true,
          province: true,
          city: true,
          district: true,
          village: true,
          postalCode: true,
          addressDetail: true,
          isDefault: true,
        },
      },
      orders: {
        orderBy: { createdAt: "desc" },
        take: 10,
        select: {
          id: true,
          orderNumber: true,
          status: true,
          grandTotal: true,
          createdAt: true,
        },
      },
    },
  });

  if (!customer) {
    notFound();
  }

  const [orderCount, paidTransactionSummary] = await Promise.all([
    prisma.order.count({
      where: {
        userId: customerId,
      },
    }),
    prisma.order.aggregate({
      where: {
        userId: customerId,
        status: {
          notIn: ["CANCELLED", "REFUNDED"],
        },
        payments: {
          some: {
            status: "PAID",
          },
        },
      },
      _sum: {
        grandTotal: true,
      },
    }),
  ]);

  const currencyFormatter = new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  });

  const dateFormatter = new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  const dateTimeFormatter = new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  const statusLabel =
    customer.status === "ACTIVE"
      ? "Aktif"
      : customer.status === "INACTIVE"
        ? "Nonaktif"
        : "Ditangguhkan";

  const statusVariant =
    customer.status === "ACTIVE"
      ? "default"
      : customer.status === "INACTIVE"
        ? "secondary"
        : "destructive";

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="space-y-4">
        <Button
          variant="ghost"
          size="sm"
          nativeButton={false}
          render={<Link href="/owner/customers" />}
          className="-ml-2 text-muted-foreground"
        >
          <ArrowLeft className="size-4" />
          Kembali ke Daftar Customer
        </Button>

        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">
            Detail Customer
          </h1>
          <p className="text-sm text-muted-foreground">
            Informasi akun dan aktivitas pelanggan WEARLY.
          </p>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Card>
          <CardContent className="space-y-1 p-5">
            <p className="text-sm text-muted-foreground">Total Pesanan</p>
            <p className="text-2xl font-semibold tabular-nums">
              {orderCount.toLocaleString("id-ID")}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="space-y-1 p-5">
            <p className="text-sm text-muted-foreground">Total Transaksi</p>
            <p className="text-2xl font-semibold tracking-tight tabular-nums">
              {currencyFormatter.format(
                Number(paidTransactionSummary._sum.grandTotal ?? 0),
              )}
            </p>
          </CardContent>
        </Card>
      </div>

      <Card className="gap-0 py-0">
        <CardHeader className="border-b px-5 py-5">
          <div className="flex items-center gap-3">
            <div className="flex size-11 shrink-0 items-center justify-center rounded-full bg-muted">
              <UserRound className="size-5 text-muted-foreground" />
            </div>

            <div className="min-w-0 flex-1 space-y-1">
              <CardTitle className="truncate">{customer.name}</CardTitle>
              <CardDescription>Customer WEARLY</CardDescription>
            </div>

            <Badge variant={statusVariant}>{statusLabel}</Badge>
          </div>
        </CardHeader>

        <CardContent className="divide-y p-0">
          <DetailRow label="ID Customer" value={customer.id.toString()} />
          <DetailRow label="Nama Lengkap" value={customer.name} />
          <DetailRow label="Email" value={customer.email} />
          <DetailRow label="Nomor Telepon" value={customer.phone || "Belum diisi"} />
          <DetailRow
            label="Jenis Kelamin"
            value={customer.customerProfile?.gender || "Belum diisi"}
          />
          <DetailRow
            label="Tanggal Lahir"
            value={
              customer.customerProfile?.birthDate
                ? dateFormatter.format(customer.customerProfile.birthDate)
                : "Belum diisi"
            }
          />
          <DetailRow label="Status Akun" value={statusLabel} />
          <DetailRow
            label="Tanggal Bergabung"
            value={dateTimeFormatter.format(customer.createdAt)}
          />
          <DetailRow
            label="Terakhir Diperbarui"
            value={dateTimeFormatter.format(customer.updatedAt)}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Pengelolaan Akun</CardTitle>
          <CardDescription>
            Atur akses pelanggan ke akun WEARLY.
          </CardDescription>
        </CardHeader>

        <CardContent>
          <CustomerStatusButton
            customerId={customer.id.toString()}
            status={customer.status}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <MapPin className="size-5 text-muted-foreground" />
            <CardTitle>Alamat Pelanggan</CardTitle>
          </div>
          <CardDescription>
            Daftar alamat pengiriman yang tersimpan.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-3">
          {customer.addresses.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Pelanggan belum memiliki alamat tersimpan.
            </p>
          ) : (
            customer.addresses.map((address) => (
              <div
                key={address.id.toString()}
                className="space-y-2 rounded-lg border p-4"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-medium">{address.recipientName}</p>
                  {address.isDefault && (
                    <Badge variant="secondary">Alamat Utama</Badge>
                  )}
                </div>

                <p className="text-sm text-muted-foreground">
                  {address.phone}
                </p>
                <p className="text-sm leading-relaxed">
                  {address.addressDetail}, {address.village},{" "}
                  {address.district}, {address.city}, {address.province},{" "}
                  {address.postalCode}
                </p>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <ShoppingBag className="size-5 text-muted-foreground" />
            <CardTitle>Riwayat Pesanan</CardTitle>
          </div>
          <CardDescription>
            Menampilkan maksimal 10 pesanan terbaru dari{" "}
            {orderCount.toLocaleString("id-ID")} total pesanan.
          </CardDescription>
        </CardHeader>

        <CardContent>
          {customer.orders.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Pelanggan belum memiliki riwayat pesanan.
            </p>
          ) : (
            <div className="divide-y">
              {customer.orders.map((order) => (
                <div
                  key={order.id.toString()}
                  className="flex flex-col gap-2 py-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="space-y-1">
                    <p className="text-sm font-medium">
                      {order.orderNumber}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {dateTimeFormatter.format(order.createdAt)}
                    </p>
                    <Badge variant="secondary">{order.status}</Badge>
                  </div>

                  <p className="text-sm font-semibold tabular-nums">
                    {currencyFormatter.format(Number(order.grandTotal))}
                  </p>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function DetailRow({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="grid gap-1 px-5 py-4 sm:grid-cols-[180px_1fr] sm:gap-4">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="wrap-break-word text-sm font-medium text-foreground">
        {value}
      </p>
    </div>
  );
}
