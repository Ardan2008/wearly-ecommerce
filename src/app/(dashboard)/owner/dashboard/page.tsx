import {
  ArrowUpRight,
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
  CardTitle,
} from "@/components/ui/card";

const statistics = [
  {
    title: "Total Penjualan",
    description: "Akumulasi penjualan WEARLY",
    icon: ShoppingBag,
  },
  {
    title: "Total Pesanan",
    description: "Seluruh pesanan pelanggan",
    icon: ClipboardList,
  },
  {
    title: "Total Produk",
    description: "Produk yang tersedia di toko",
    icon: Package,
  },
  {
    title: "Total Pelanggan",
    description: "Jumlah akun pelanggan",
    icon: Users,
  },
];

export default function OwnerDashboardPage() {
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
                    —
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

      {/* Activity Summary */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between gap-3">
            <div className="space-y-1">
              <CardTitle>Ringkasan Aktivitas</CardTitle>
              <CardDescription>
                Informasi aktivitas terbaru pada website WEARLY.
              </CardDescription>
            </div>

            <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted">
              <ArrowUpRight className="size-4 text-muted-foreground" />
            </div>
          </div>
        </CardHeader>

        <CardContent>
          <div className="flex min-h-40 flex-col items-center justify-center rounded-lg border border-dashed px-5 py-8 text-center">
            <div className="mb-3 flex size-11 items-center justify-center rounded-full bg-muted">
              <ClipboardList className="size-5 text-muted-foreground" />
            </div>

            <p className="text-sm font-medium">
              Belum ada data aktivitas
            </p>

            <p className="mt-1 max-w-sm text-xs text-muted-foreground">
              Aktivitas pesanan dan penjualan akan ditampilkan setelah
              modul terkait terintegrasi.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
