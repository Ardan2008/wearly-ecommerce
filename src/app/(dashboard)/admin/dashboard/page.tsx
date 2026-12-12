import {
  AlertTriangle,
  ClipboardList,
  CreditCard,
  Package,
  ShoppingBag,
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
    title: "Pesanan Baru",
    description: "Pesanan yang baru masuk",
    icon: ShoppingBag,
  },
  {
    title: "Menunggu Pembayaran",
    description: "Pesanan belum dibayar",
    icon: CreditCard,
  },
  {
    title: "Perlu Diproses",
    description: "Pesanan yang perlu ditangani",
    icon: ClipboardList,
  },
  {
    title: "Stok Menipis",
    description: "Produk dengan stok rendah",
    icon: AlertTriangle,
  },
];

export default function AdminDashboardPage() {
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

      {/* Latest Orders */}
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
          <div className="flex min-h-40 flex-col items-center justify-center rounded-lg border border-dashed px-5 py-8 text-center">
            <div className="mb-3 flex size-11 items-center justify-center rounded-full bg-muted">
              <ClipboardList className="size-5 text-muted-foreground" />
            </div>

            <p className="text-sm font-medium">
              Belum ada data pesanan
            </p>

            <p className="mt-1 max-w-sm text-xs text-muted-foreground">
              Daftar pesanan terbaru akan ditampilkan setelah modul
              pemesanan terintegrasi.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
