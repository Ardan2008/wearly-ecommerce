"use client";

import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

type DailyRevenue = {
  date: string;
  revenue: number;
};

function formatRupiah(value: number) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value);
}

function formatDate(value: string) {
  const [year, month, day] = value.split("-").map(Number);

  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
  }).format(new Date(Date.UTC(year, month - 1, day)));
}

export function ReportsCharts({
  dailyRevenue,
}: {
  dailyRevenue: DailyRevenue[];
}) {
  return (
    <div className="h-[300px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart
          data={dailyRevenue}
          margin={{ top: 12, right: 12, left: 12, bottom: 4 }}
        >
          <CartesianGrid strokeDasharray="3 3" vertical={false} />
          <XAxis
            dataKey="date"
            tickFormatter={formatDate}
            tickLine={false}
            axisLine={false}
            minTickGap={24}
            fontSize={12}
          />
          <YAxis
            tickFormatter={(value: number) =>
              value >= 1_000_000
                ? `${(value / 1_000_000).toFixed(1)} jt`
                : value >= 1_000
                  ? `${(value / 1_000).toFixed(0)} rb`
                  : value.toString()
            }
            tickLine={false}
            axisLine={false}
            width={65}
            fontSize={12}
          />
          <Tooltip
            formatter={(value) => [
              formatRupiah(Number(value)),
              "Pembayaran berhasil",
            ]}
            labelFormatter={(label) => formatDate(String(label))}
          />
          <Line
            type="monotone"
            dataKey="revenue"
            stroke="var(--color-primary)"
            strokeWidth={2}
            dot={false}
            activeDot={{ r: 5 }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
