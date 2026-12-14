"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Plus, Pencil, Search, Truck } from "lucide-react";

import { Button } from "@/components/ui/button";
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

import { ShippingOptionStatusButton } from "./shipping-option-status-button";
import { ShippingOptionDeleteButton } from "./shipping-option-delete-button";

type ShippingOptionItem = {
  id: string;
  courierName: string;
  serviceName: string;
  shippingCost: string;
  estimatedDelivery: string | null;
  isActive: boolean;
};

type ShippingOptionListProps = {
  shippingOptions: ShippingOptionItem[];
  basePath: "/owner/shipments" | "/admin/shipments";
  canDelete: boolean;
};

function formatCurrency(value: string) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(Number(value));
}

export function ShippingOptionList({
  shippingOptions,
  basePath,
  canDelete,
}: ShippingOptionListProps) {
  const [search, setSearch] = useState("");

  const filteredShippingOptions = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    if (!keyword) return shippingOptions;

    return shippingOptions.filter((option) =>
      [
        option.courierName,
        option.serviceName,
        option.estimatedDelivery ?? "",
      ].some((value) => value.toLowerCase().includes(keyword)),
    );
  }, [shippingOptions, search]);

  const activeCount = shippingOptions.filter(
    (option) => option.isActive,
  ).length;

  const inactiveCount = shippingOptions.length - activeCount;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Pengiriman
          </h1>

          <p className="mt-1 text-sm text-muted-foreground">
            Kelola kurir, layanan, biaya, dan estimasi pengiriman WEARLY.
          </p>
        </div>

        <Button
          nativeButton={false}
          render={<Link href={`${basePath}/new`} />}
        >
          <Plus className="size-4" />
          Tambah Layanan
        </Button>
      </div>

      {/* Statistik */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-muted-foreground">
              Total Layanan
            </p>
            <p className="mt-2 text-2xl font-semibold tabular-nums">
              {shippingOptions.length}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-muted-foreground">
              Layanan Aktif
            </p>
            <p className="mt-2 text-2xl font-semibold tabular-nums">
              {activeCount}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-muted-foreground">
              Layanan Nonaktif
            </p>
            <p className="mt-2 text-2xl font-semibold tabular-nums">
              {inactiveCount}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Daftar Layanan */}
      <Card className="gap-0 overflow-hidden py-0">
        <CardHeader className="border-b py-5">
          <CardTitle>Daftar Layanan Pengiriman</CardTitle>
          <CardDescription>
            Daftar seluruh kurir dan layanan pengiriman yang tersedia.
          </CardDescription>

          <div className="relative mt-2 max-w-sm">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />

            <Input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Cari kurir atau layanan..."
              className="pl-9"
            />
          </div>
        </CardHeader>

        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Kurir</TableHead>
                  <TableHead>Layanan</TableHead>
                  <TableHead>Biaya Pengiriman</TableHead>
                  <TableHead>Estimasi</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Aksi</TableHead>
                </TableRow>
              </TableHeader>

              <TableBody>
                {filteredShippingOptions.map((option) => (
                  <TableRow key={option.id}>
                    <TableCell>
                      <div className="flex items-center gap-2 font-medium">
                        <Truck className="size-4 text-muted-foreground" />
                        {option.courierName}
                      </div>
                    </TableCell>

                    <TableCell>{option.serviceName}</TableCell>

                    <TableCell className="font-medium tabular-nums">
                      {formatCurrency(option.shippingCost)}
                    </TableCell>

                    <TableCell className="text-muted-foreground">
                      {option.estimatedDelivery || "-"}
                    </TableCell>

                    <TableCell>
                      <Badge
                        variant={
                          option.isActive ? "secondary" : "destructive"
                        }
                      >
                        {option.isActive ? "Aktif" : "Nonaktif"}
                      </Badge>
                    </TableCell>

                    <TableCell>
                      <div className="flex justify-end gap-2">
                        <Button
                          nativeButton={false}
                          render={
                            <Link
                              href={`${basePath}/${option.id}/edit`}
                            />
                          }
                          variant="outline"
                          size="icon"
                          title="Edit layanan"
                          aria-label={`Edit ${option.courierName} ${option.serviceName}`}
                        >
                          <Pencil className="size-4" />
                        </Button>

                        <ShippingOptionStatusButton
                          shippingOptionId={option.id}
                          isActive={option.isActive}
                        />

                        {canDelete && (
                          <ShippingOptionDeleteButton
                            shippingOptionId={option.id}
                            shippingOptionName={`${option.courierName} ${option.serviceName}`}
                          />
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}

                {filteredShippingOptions.length === 0 && (
                  <TableRow>
                    <TableCell
                      colSpan={6}
                      className="h-32 text-center text-muted-foreground"
                    >
                      {shippingOptions.length === 0
                        ? "Belum ada layanan pengiriman. Tambahkan layanan pertama."
                        : "Layanan pengiriman tidak ditemukan."}
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>

        <div className="border-t px-5 py-3 text-xs text-muted-foreground">
          Menampilkan {filteredShippingOptions.length} dari{" "}
          {shippingOptions.length} layanan pengiriman
        </div>
      </Card>
    </div>
  );
}
