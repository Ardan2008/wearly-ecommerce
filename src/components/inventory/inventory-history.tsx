"use client";

import { useMemo, useState } from "react";
import { Search, ChevronLeft, ChevronRight } from "lucide-react";

import { matchesInventorySearch } from "./inventory-search";

type MovementType = "IN" | "OUT" | "RETURN" | "ADJUSTMENT";

export type InventoryHistoryItem = {
  id: string;
  productName: string;
  sku: string;
  size: string;
  color: string;
  colorHex: string | null;
  movementType: MovementType;
  quantity: number;
  stockBefore: number;
  stockAfter: number;
  referenceType: string | null;
  notes: string | null;
  actor: string;
  createdAt: string;
};

type InventoryHistoryProps = {
  items: InventoryHistoryItem[];
};

const ITEMS_PER_PAGE = 10;

const movementLabels: Record<MovementType, string> = {
  IN: "Stok Masuk",
  OUT: "Stok Keluar",
  RETURN: "Pengembalian",
  ADJUSTMENT: "Penyesuaian",
};

const movementStyles: Record<MovementType, string> = {
  IN: "bg-green-100 text-green-700",
  OUT: "bg-red-100 text-red-700",
  RETURN: "bg-blue-100 text-blue-700",
  ADJUSTMENT: "bg-amber-100 text-amber-700",
};

export function InventoryHistory({ items }: InventoryHistoryProps) {
  const [search, setSearch] = useState("");
  const [movementFilter, setMovementFilter] = useState("ALL");
  const [currentPage, setCurrentPage] = useState(1);

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      const matchesSearch = matchesInventorySearch(
        [
          item.productName,
          item.sku,
          item.size,
          item.color,
          item.notes ?? "",
          item.actor,
          item.referenceType ?? "",
        ],
        search,
      );

      const matchesMovement =
        movementFilter === "ALL" ||
        item.movementType === movementFilter;

      return matchesSearch && matchesMovement;
    });
  }, [items, search, movementFilter]);

  const totalPages = Math.ceil(filteredItems.length / ITEMS_PER_PAGE);

  const paginatedItems = filteredItems.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE,
  );

  function handleSearchChange(value: string) {
    setSearch(value);
    setCurrentPage(1);
  }

  function handleMovementFilterChange(value: string) {
    setMovementFilter(value);
    setCurrentPage(1);
  }

  return (
    <section className="space-y-4">
      <div className="space-y-1">
        <h2 className="text-lg font-semibold tracking-tight">
          Riwayat Pergerakan Stok
        </h2>
        <p className="text-sm text-muted-foreground">
          Catatan perubahan stok manual maupun otomatis. Menampilkan maksimal 100 aktivitas terbaru.
        </p>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            value={search}
            onChange={(event) => handleSearchChange(event.target.value)}
            placeholder="Cari produk, SKU, ukuran, warna, catatan, atau pelaku..."
            className="h-10 w-full rounded-md border border-input bg-background pl-9 pr-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
        </div>

        <select
          value={movementFilter}
          onChange={(event) =>
            handleMovementFilterChange(event.target.value)
          }
          className="h-10 rounded-md border border-input bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <option value="ALL">Semua Pergerakan</option>
          <option value="IN">Stok Masuk</option>
          <option value="OUT">Stok Keluar</option>
          <option value="RETURN">Pengembalian</option>
          <option value="ADJUSTMENT">Penyesuaian</option>
        </select>
      </div>

      <div className="overflow-x-auto rounded-lg border">
        <table className="w-full min-w-[1350px] text-sm">
          <thead className="bg-muted/50">
            <tr className="border-b text-left">
              <th className="px-4 py-3 font-medium">Waktu</th>
              <th className="px-4 py-3 font-medium">Produk</th>
              <th className="px-4 py-3 font-medium">SKU</th>
              <th className="px-4 py-3 font-medium">Ukuran</th>
              <th className="px-4 py-3 font-medium">Warna</th>
              <th className="px-4 py-3 font-medium">Pergerakan</th>
              <th className="px-4 py-3 font-medium">Jumlah</th>
              <th className="px-4 py-3 font-medium">Stok Sebelum</th>
              <th className="px-4 py-3 font-medium">Stok Sesudah</th>
              <th className="px-4 py-3 font-medium">Catatan</th>
              <th className="px-4 py-3 font-medium">Pelaku</th>
            </tr>
          </thead>

          <tbody>
            {paginatedItems.length === 0 ? (
              <tr>
                <td
                  colSpan={11}
                  className="px-4 py-10 text-center text-muted-foreground"
                >
                  {items.length === 0
                    ? "Belum ada riwayat pergerakan stok."
                    : "Tidak ada riwayat yang sesuai dengan pencarian."}
                </td>
              </tr>
            ) : (
              paginatedItems.map((item) => {
                const difference = item.stockAfter - item.stockBefore;
                const differenceLabel =
                  difference > 0 ? `+${difference}` : `${difference}`;

                return (
                  <tr key={item.id} className="border-b last:border-0">
                    <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">
                      {item.createdAt}
                    </td>

                    <td className="px-4 py-3 font-medium">
                      {item.productName}
                    </td>

                    <td className="whitespace-nowrap px-4 py-3">
                      {item.sku}
                    </td>

                    <td className="whitespace-nowrap px-4 py-3">
                      {item.size}
                    </td>

                    <td className="whitespace-nowrap px-4 py-3">
                      <span className="inline-flex items-center gap-2">
                        <span
                          className="size-4 rounded-full border border-border"
                          style={{
                            backgroundColor: item.colorHex || "#FFFFFF",
                          }}
                        />
                        {item.color}
                      </span>
                    </td>

                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex whitespace-nowrap rounded-md px-2 py-1 text-xs font-medium ${movementStyles[item.movementType]}`}
                      >
                        {movementLabels[item.movementType]}
                      </span>
                      {item.referenceType && (
                        <p className="mt-1 text-xs text-muted-foreground">
                          {item.referenceType}
                        </p>
                      )}
                    </td>

                    <td className="whitespace-nowrap px-4 py-3 font-semibold tabular-nums">
                      {differenceLabel} unit
                    </td>

                    <td className="px-4 py-3 tabular-nums">
                      {item.stockBefore.toLocaleString("id-ID")}
                    </td>

                    <td className="px-4 py-3 tabular-nums">
                      {item.stockAfter.toLocaleString("id-ID")}
                    </td>

                    <td className="max-w-56 px-4 py-3">
                      <p className="whitespace-pre-wrap break-words text-muted-foreground">
                        {item.notes || "Tidak ada catatan"}
                      </p>
                    </td>

                    <td className="whitespace-nowrap px-4 py-3">
                      {item.actor}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-muted-foreground">
          Menampilkan{" "}
          {filteredItems.length === 0
            ? 0
            : (currentPage - 1) * ITEMS_PER_PAGE + 1}
          {"–"}
          {Math.min(currentPage * ITEMS_PER_PAGE, filteredItems.length)} dari{" "}
          {filteredItems.length.toLocaleString("id-ID")} aktivitas
        </p>

        <div className="flex items-center gap-2">
          <span className="mr-2 text-sm text-muted-foreground">
            Halaman {totalPages === 0 ? 0 : currentPage} dari {totalPages}
          </span>

          <button
            type="button"
            onClick={() =>
              setCurrentPage((page) => Math.max(1, page - 1))
            }
            disabled={currentPage <= 1}
            className="inline-flex size-9 items-center justify-center rounded-md border hover:bg-accent disabled:pointer-events-none disabled:opacity-50"
            aria-label="Halaman sebelumnya"
          >
            <ChevronLeft className="size-4" />
          </button>

          <button
            type="button"
            onClick={() =>
              setCurrentPage((page) => Math.min(totalPages, page + 1))
            }
            disabled={currentPage >= totalPages || totalPages === 0}
            className="inline-flex size-9 items-center justify-center rounded-md border hover:bg-accent disabled:pointer-events-none disabled:opacity-50"
            aria-label="Halaman berikutnya"
          >
            <ChevronRight className="size-4" />
          </button>
        </div>
      </div>
    </section>
  );
}
