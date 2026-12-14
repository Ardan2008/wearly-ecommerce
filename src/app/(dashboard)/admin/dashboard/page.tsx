import {
  AlertTriangle,
  ClipboardList,
  CreditCard,
  ShoppingBag,
} from "lucide-react";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
} from "@/components/ui/card";

import { RecentOrders } from "@/components/dashboard/recent-orders";
import { requireRole } from "@/lib/auth-guard";
import { prisma } from "@/lib/prisma";

function getTodayRangeWIB() {
  const now = new Date();

  const jakartaDate = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);

  const [year, month, day] = jakartaDate.split("-").map(Number);

  const start = new Date(
    Date.UTC(year, month - 1, day) - 7 * 60 * 60 * 1000,
  );

  const end = new Date(start.getTime() + 24 * 60 * 60 * 1000);

  return { start, end };
}

export default async function AdminDashboardPage() {
  await requireRole("ADMIN");

  const { start, end } = getTodayRangeWIB();

  const [
    newOrders,
    pendingPayments,
    ordersToProcess,
    lowStockVariants,
  ] = await Promise.all([
    prisma.order.count({
      where: {
        createdAt: {
          gte: start,
          lt: end,
        },
      },
    }),

    prisma.order.count({
      where: {
        status: "PENDING_PAYMENT",
      },
    }),

    prisma.order.count({
      where: {
        status: "PROCESSING",
      },
    }),

    prisma.productVariant.count({
      where: {
        isActive: true,
        stockQuantity: {
          lte: 5,
        },
        product: {
          is: {
            status: "ACTIVE",
          },
        },
      },
    }),
  ]);

  const statistics = [
    {
      title: "Pesanan Baru",
      value: newOrders,
      description: "Pesanan masuk hari ini",
      icon: ShoppingBag,
    },
    {
      title: "Menunggu Pembayaran",
      value: pendingPayments,
      description: "Pesanan belum dibayar",
      icon: CreditCard,
    },
    {
      title: "Perlu Diproses",
      value: ordersToProcess,
      description: "Pesanan berstatus diproses",
      icon: ClipboardList,
    },
    {
      title: "Stok Menipis",
      value: lowStockVariants,
      description: "Varian aktif dengan stok ≤ 5",
      icon: AlertTriangle,
    },
  ];

  return (
    <div className="mx-auto max-w-7xl space-y-8">
      {/* Page Header */}
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">
          Dashboard Admin
        </h1>
        <p className="text-sm text-muted-foreground">
          Ringkasan aktivitas operasional WEARLY.
        </p>
      </div>

      {/* Statistics */}
      <section className="space-y-4">
        <div>
          <h2 className="text-base font-semibold">
            Ringkasan Operasional
          </h2>
          <p className="text-sm text-muted-foreground">
            Pantau aktivitas pesanan dan kondisi persediaan toko.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {statistics.map((item) => {
            const Icon = item.icon;

            return (
              <Card key={item.title} className="gap-4">
                <CardHeader className="flex flex-row items-center justify-between space-y-0">
                  <CardDescription>{item.title}</CardDescription>

                  <div className="flex size-9 items-center justify-center rounded-lg bg-muted">
                    <Icon className="size-4 text-muted-foreground" />
                  </div>
                </CardHeader>

                <CardContent className="space-y-1">
                  <p className="text-2xl font-semibold tracking-tight">
                    {item.value.toLocaleString("id-ID")}
                  </p>

                  <p className="text-xs text-muted-foreground">
                    {item.description}
                  </p>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </section>

      {/* Latest Orders */}
      <section className="space-y-4">
        <div>
          <h2 className="text-base font-semibold">
            Aktivitas Pesanan
          </h2>
          <p className="text-sm text-muted-foreground">
            Pantau pesanan terbaru dari pelanggan WEARLY.
          </p>
        </div>

        <RecentOrders basePath="/admin" limit={5} />
      </section>
    </div>
  );
}
