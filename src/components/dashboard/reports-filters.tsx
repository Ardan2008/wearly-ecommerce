"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";

export function ReportsFilters({
  initialPeriod,
  initialStart,
  initialEnd,
}: {
  initialPeriod: string;
  initialStart: string;
  initialEnd: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [period, setPeriod] = useState(initialPeriod);
  const [start, setStart] = useState(initialStart);
  const [end, setEnd] = useState(initialEnd);

  function applyFilter(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const params = new URLSearchParams(searchParams.toString());
    params.set("period", period);

    if (period === "custom") {
      params.set("start", start);
      params.set("end", end);
    } else {
      params.delete("start");
      params.delete("end");
    }

    router.push(`${pathname}?${params.toString()}`);
  }

  return (
    <form
      onSubmit={applyFilter}
      className="flex flex-col gap-3 rounded-lg border bg-card p-4 sm:flex-row sm:flex-wrap sm:items-end"
    >
      <div className="flex flex-col gap-1.5">
        <label htmlFor="report-period" className="text-sm font-medium">
          Periode laporan
        </label>
        <select
          id="report-period"
          value={period}
          onChange={(event) => setPeriod(event.target.value)}
          className="h-9 min-w-40 rounded-md border bg-background px-3 text-sm"
        >
          <option value="today">Hari ini</option>
          <option value="7days">7 hari terakhir</option>
          <option value="30days">30 hari terakhir</option>
          <option value="month">Bulan ini</option>
          <option value="custom">Rentang kustom</option>
        </select>
      </div>

      {period === "custom" && (
        <>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="report-start" className="text-sm font-medium">
              Dari tanggal
            </label>
            <input
              id="report-start"
              type="date"
              value={start}
              max={end || undefined}
              onChange={(event) => setStart(event.target.value)}
              required
              className="h-9 rounded-md border bg-background px-3 text-sm"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="report-end" className="text-sm font-medium">
              Sampai tanggal
            </label>
            <input
              id="report-end"
              type="date"
              value={end}
              min={start || undefined}
              onChange={(event) => setEnd(event.target.value)}
              required
              className="h-9 rounded-md border bg-background px-3 text-sm"
            />
          </div>
        </>
      )}

      <Button type="submit" size="sm">
        Terapkan Filter
      </Button>
    </form>
  );
}
