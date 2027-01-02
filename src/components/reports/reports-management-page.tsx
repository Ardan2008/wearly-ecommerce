import { ReportsCharts } from "@/components/dashboard/reports-charts";
import { ReportsFilters } from "@/components/dashboard/reports-filters";
import {
  getReportsData,
  getReportsDateRange,
} from "@/lib/reports/reports-data";

const STATUS_LABELS: Record<string, string> = {
  PENDING_PAYMENT: "Menunggu Pembayaran",
  AWAITING_CONFIRMATION: "Menunggu Konfirmasi",
  PROCESSING: "Diproses",
  SHIPPED: "Dikirim",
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

function getDateInputValue(date: Date) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);

  const values = Object.fromEntries(
    parts.map((part) => [part.type, part.value]),
  );

  return `${values.year}-${values.month}-${values.day}`;
}

function formatDateRange(start: Date, end: Date) {
  const formatter = new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Jakarta",
  });

  const lastDay = new Date(end.getTime() - 1);

  return `${formatter.format(start)} - ${formatter.format(lastDay)}`;
}

function MetricCard({
  title,
  value,
  description,
}: {
  title: string;
  value: string;
  description: string;
}) {
  return (
    <div className="rounded-xl border bg-card p-5">
      <p className="text-sm text-muted-foreground">{title}</p>
      <p className="mt-2 text-2xl font-semibold tracking-tight">{value}</p>
      <p className="mt-1 text-xs text-muted-foreground">{description}</p>
    </div>
  );
}

export async function ReportsManagementPage({
  period,
  startDate,
  endDate,
}: {
  period?: string;
  startDate?: string;
  endDate?: string;
}) {
  const selectedPeriod = period ?? "30days";
  const range = getReportsDateRange(
    selectedPeriod,
    startDate,
    endDate,
  );

  const data = await getReportsData(range);

  const metrics = [
    {
      title: "Total Pendapatan",
      value: formatRupiah(data.totalRevenue),
      description: "Dari pembayaran yang berhasil",
    },
    {
      title: "Total Pesanan",
      value: data.totalOrders.toLocaleString("id-ID"),
      description: "Pesanan dibuat pada periode ini",
    },
    {
      title: "Pesanan Berhasil",
      value: data.successfulOrders.toLocaleString("id-ID"),
      description: "Pesanan dengan pembayaran berhasil",
    },
    {
      title: "Rata-rata Pesanan",
      value: formatRupiah(data.averageOrderValue),
      description: "Pendapatan per pesanan berhasil",
    },
    {
      title: "Varian Stok Menipis",
      value: data.lowStockVariants.toLocaleString("id-ID"),
      description: "Stok aktif sebanyak 5 atau kurang",
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">
          Sales Reports & Analytics
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Pantau performa penjualan dan kondisi stok WEARLY.
        </p>
      </div>

      <ReportsFilters
        initialPeriod={selectedPeriod}
        initialStart={getDateInputValue(range.start)}
        initialEnd={getDateInputValue(new Date(range.end.getTime() - 1))}
      />

      <div>
        <p className="mb-3 text-sm text-muted-foreground">
          Periode: {formatDateRange(range.start, range.end)}
        </p>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {metrics.map((metric) => (
            <MetricCard
              key={metric.title}
              title={metric.title}
              value={metric.value}
              description={metric.description}
            />
          ))}
        </div>
      </div>

      <section className="rounded-xl border bg-card p-5">
        <div className="mb-5">
          <h2 className="font-semibold">Tren Pendapatan</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Total pembayaran berhasil per hari.
          </p>
        </div>

        {data.dailyRevenue.length > 0 ? (
          <ReportsCharts dailyRevenue={data.dailyRevenue} />
        ) : (
          <p className="py-12 text-center text-sm text-muted-foreground">
            Belum ada data pendapatan pada periode ini.
          </p>
        )}
      </section>

      <div className="grid gap-6 xl:grid-cols-2">
        <section className="rounded-xl border bg-card p-5">
          <div className="mb-4">
            <h2 className="font-semibold">Produk Terlaris</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Berdasarkan jumlah unit dari pesanan yang telah dibayar.
            </p>
          </div>

          {data.bestSellingProducts.length > 0 ? (
            <div className="divide-y">
              {data.bestSellingProducts.map((product, index) => (
                <div
                  key={product.productName}
                  className="flex items-center justify-between gap-4 py-3"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-muted text-sm font-medium">
                      {index + 1}
                    </span>
                    <p className="truncate text-sm font-medium">
                      {product.productName}
                    </p>
                  </div>
                  <p className="shrink-0 text-sm font-semibold">
                    {product.quantity.toLocaleString("id-ID")} unit
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <p className="py-10 text-center text-sm text-muted-foreground">
              Belum ada produk terjual pada periode ini.
            </p>
          )}
        </section>

        <section className="rounded-xl border bg-card p-5">
          <div className="mb-4">
            <h2 className="font-semibold">Status Pesanan</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Status terkini pesanan yang dibuat pada periode ini.
            </p>
          </div>

          {data.orderStatuses.length > 0 ? (
            <div className="divide-y">
              {data.orderStatuses.map((item) => (
                <div
                  key={item.status}
                  className="flex items-center justify-between gap-4 py-3"
                >
                  <p className="text-sm">
                    {STATUS_LABELS[item.status] ?? item.status}
                  </p>
                  <p className="text-sm font-semibold">
                    {item.count.toLocaleString("id-ID")}
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <p className="py-10 text-center text-sm text-muted-foreground">
              Belum ada pesanan pada periode ini.
            </p>
          )}
        </section>
      </div>
    </div>
  );
}
