import {
  ClipboardList,
  Package,
  ShoppingBag,
  Users,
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

export default async function OwnerDashboardPage() {
  await requireRole("OWNER");

  const [
    totalSales,
    totalOrders,
    totalProducts,
    totalCustomers,
  ] = await Promise.all([
    prisma.payment.aggregate({
      where: {
        status: "PAID",
      },
      _sum: {
        amount: true,
      },
    }),

    prisma.order.count(),

    prisma.product.count({
      where: {
        status: "ACTIVE",
      },
    }),

    prisma.user.count({
      where: {
        status: "ACTIVE",
        role: {
          is: {
            name: "CUSTOMER",
          },
        },
      },
    }),
  ]);

  const statistics = [
    {
      title: "Total Penjualan",
      value: new Intl.NumberFormat("id-ID", {
        style: "currency",
        currency: "IDR",
        maximumFractionDigits: 0,
      }).format(Number(totalSales._sum.amount ?? 0)),
      description: "Total pembayaran berhasil",
      icon: ShoppingBag,
    },
    {
      title: "Total Pesanan",
      value: totalOrders.toLocaleString("id-ID"),
      description: "Seluruh pesanan pelanggan",
      icon: ClipboardList,
    },
    {
      title: "Total Produk",
      value: totalProducts.toLocaleString("id-ID"),
      description: "Produk dengan status aktif",
      icon: Package,
    },
    {
      title: "Total Pelanggan",
      value: totalCustomers.toLocaleString("id-ID"),
      description: "Akun pelanggan aktif",
      icon: Users,
    },
  ];

  return (
    <div className="mx-auto max-w-7xl space-y-8">
      {/* Page Header */}
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">
          Dashboard Owner
        </h1>
        <p className="text-sm text-muted-foreground">
          Ringkasan dan pengelolaan website WEARLY.
        </p>
      </div>

      {/* Statistics */}
      <section className="space-y-4">
        <div>
          <h2 className="text-base font-semibold">
            Ringkasan Statistik
          </h2>
          <p className="text-sm text-muted-foreground">
            Gambaran umum performa toko WEARLY.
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
                    {item.value}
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

      {/* Recent Activity */}
      <section className="space-y-4">
        <div>
          <h2 className="text-base font-semibold">
            Ringkasan Aktivitas
          </h2>
          <p className="text-sm text-muted-foreground">
            Informasi aktivitas terbaru pada website WEARLY.
          </p>
        </div>

        <RecentOrders basePath="/owner" limit={5} />
      </section>
    </div>
  );
}
