"use client";

import { useMemo, useState } from "react";
import { Search } from "lucide-react";

import { InventoryStockAction } from "./inventory-stock-action";
import { matchesInventorySearch } from "./inventory-search";

import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

type InventoryItem = {
  id: string;
  productName: string;
  sku: string;
  size: string;
  color: string;
  colorHex: string | null;
  stockQuantity: number;
  isActive: boolean;
};

type InventoryListProps = {
  items: InventoryItem[];
};

const stockStatusOptions = [
  { value: "ALL", label: "Semua Stok" },
  { value: "AVAILABLE", label: "Tersedia" },
  { value: "LOW_STOCK", label: "Menipis" },
  { value: "OUT_OF_STOCK", label: "Habis" },
];

const variantStatusOptions = [
  { value: "ALL", label: "Semua Varian" },
  { value: "ACTIVE", label: "Aktif" },
  { value: "INACTIVE", label: "Nonaktif" },
];

const LOW_STOCK_THRESHOLD = 5;

export function InventoryList({ items }: InventoryListProps) {
  const [search, setSearch] = useState("");
  const [stockFilter, setStockFilter] = useState("ALL");
  const [variantFilter, setVariantFilter] = useState("ALL");

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      const matchesSearch = matchesInventorySearch(
        [item.productName, item.sku, item.size, item.color],
        search,
      );

      const stockStatus =
        item.stockQuantity === 0
          ? "OUT_OF_STOCK"
          : item.stockQuantity <= LOW_STOCK_THRESHOLD
            ? "LOW_STOCK"
            : "AVAILABLE";

      const matchesStock =
        stockFilter === "ALL" || stockStatus === stockFilter;

      const matchesVariant =
        variantFilter === "ALL" ||
        (variantFilter === "ACTIVE" && item.isActive) ||
        (variantFilter === "INACTIVE" && !item.isActive);

      return matchesSearch && matchesStock && matchesVariant;
    });
  }, [items, search, stockFilter, variantFilter]);

  return (
    <Card className="gap-0 py-0">
      <CardHeader className="gap-4 border-b px-5 py-4">
        <div className="space-y-1">
          <CardTitle>Daftar Persediaan</CardTitle>

          <CardDescription>
            Menampilkan {filteredItems.length.toLocaleString("id-ID")} dari{" "}
            {items.length.toLocaleString("id-ID")} varian produk.
          </CardDescription>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <div className="relative">
            <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />

            <Input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Cari produk, SKU, ukuran, warna..."
              className="pl-9"
            />
          </div>

          <Select
            value={stockFilter}
            onValueChange={(value) => setStockFilter(value ?? "ALL")}
          >
            <SelectTrigger className="w-full">
              <SelectValue placeholder="Filter stok" />
            </SelectTrigger>

            <SelectContent>
              {stockStatusOptions.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select
            value={variantFilter}
            onValueChange={(value) => setVariantFilter(value ?? "ALL")}
          >
            <SelectTrigger className="w-full">
              <SelectValue placeholder="Filter varian" />
            </SelectTrigger>

            <SelectContent>
              {variantStatusOptions.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </CardHeader>

      <CardContent className="p-0">
        <div className="overflow-x-auto">
          <Table className="min-w-250">
            <TableHeader>
              <TableRow>
                <TableHead className="px-5">Produk</TableHead>
                <TableHead>SKU</TableHead>
                <TableHead>Ukuran</TableHead>
                <TableHead>Warna</TableHead>
                <TableHead className="text-right">Jumlah Stok</TableHead>
                <TableHead>Status Stok</TableHead>
                <TableHead>Status Varian</TableHead>
                <TableHead className="text-center">Aksi</TableHead>
              </TableRow>
            </TableHeader>

            <TableBody>
              {filteredItems.length > 0 ? (
                filteredItems.map((item) => {
                  const stockStatus =
                    item.stockQuantity === 0
                      ? "OUT_OF_STOCK"
                      : item.stockQuantity <= LOW_STOCK_THRESHOLD
                        ? "LOW_STOCK"
                        : "AVAILABLE";

                  return (
                    <TableRow key={item.id}>
                      <TableCell className="px-5">
                        <p className="font-medium">{item.productName}</p>
                      </TableCell>

                      <TableCell className="font-mono text-xs">
                        {item.sku}
                      </TableCell>

                      <TableCell>{item.size}</TableCell>

                      <TableCell>
                        <span className="inline-flex items-center gap-2">
                          <span
                            className="size-4 rounded-full border border-border"
                            style={{
                              backgroundColor: item.colorHex || "#FFFFFF",
                            }}
                          />
                          {item.color}
                        </span>
                      </TableCell>

                      <TableCell className="text-right font-medium tabular-nums">
                        {item.stockQuantity.toLocaleString("id-ID")}
                      </TableCell>

                      <TableCell>
                        {stockStatus === "OUT_OF_STOCK" ? (
                          <Badge variant="destructive">Habis</Badge>
                        ) : stockStatus === "LOW_STOCK" ? (
                          <Badge variant="outline" className="text-amber-600">
                            Menipis
                          </Badge>
                        ) : (
                          <Badge variant="secondary">Tersedia</Badge>
                        )}
                      </TableCell>

                      <TableCell>
                        {item.isActive ? (
                          <Badge variant="default">Aktif</Badge>
                        ) : (
                          <Badge variant="outline">Nonaktif</Badge>
                        )}
                      </TableCell>

                      <TableCell>
                        <div className="flex justify-center">
                          <InventoryStockAction
                            variantId={item.id}
                            productName={item.productName}
                            sku={item.sku}
                            currentStock={item.stockQuantity}
                          />
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })
              ) : (
                <TableRow>
                  <TableCell colSpan={8} className="h-48 text-center">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <div className="rounded-full bg-muted p-3">
                        <Search className="size-5 text-muted-foreground" />
                      </div>

                      <p className="font-medium">Persediaan tidak ditemukan</p>

                      <p className="text-sm text-muted-foreground">
                        Coba ubah kata kunci pencarian atau filter.
                      </p>
                    </div>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
}
