"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { Search, ImageIcon, Pencil, Eye } from "lucide-react";

import { ProductDeleteButton } from "./product-delete-button";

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

type Product = {
  id: string;
  name: string;
  slug: string;
  category: string;
  audiences: string[];
  image: string | null;
  status: "DRAFT" | "ACTIVE" | "INACTIVE" | "ARCHIVED";
  minPrice: number | null;
  maxPrice: number | null;
  totalStock: number;
  variantCount: number;
  createdAt: string;
};

type ProductListProps = {
  products: Product[];
  basePath: string;
};

const statusOptions = [
  { value: "ALL", label: "Semua Status" },
  { value: "ACTIVE", label: "Aktif" },
  { value: "DRAFT", label: "Draft" },
  { value: "INACTIVE", label: "Nonaktif" },
  { value: "ARCHIVED", label: "Diarsipkan" },
];

const statusLabels: Record<Product["status"], string> = {
  ACTIVE: "Aktif",
  DRAFT: "Draft",
  INACTIVE: "Nonaktif",
  ARCHIVED: "Diarsipkan",
};

const statusVariants: Record<
  Product["status"],
  "default" | "secondary" | "outline" | "destructive"
> = {
  ACTIVE: "default",
  DRAFT: "secondary",
  INACTIVE: "outline",
  ARCHIVED: "destructive",
};

function formatPrice(price: number) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(price);
}

function formatPriceRange(minPrice: number | null, maxPrice: number | null) {
  if (minPrice === null || maxPrice === null) {
    return "Belum ditentukan";
  }

  if (minPrice === maxPrice) {
    return formatPrice(minPrice);
  }

  return `${formatPrice(minPrice)} - ${formatPrice(maxPrice)}`;
}

export function ProductList({ products, basePath }: ProductListProps) {
  const router = useRouter();

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const isOwner = basePath === "/owner/products";

  const filteredProducts = useMemo(() => {
    return products.filter((product) => {
      const keyword = search.toLowerCase();

      const matchesSearch =
        product.name.toLowerCase().includes(keyword) ||
        product.category.toLowerCase().includes(keyword) ||
        product.slug.toLowerCase().includes(keyword);

      const matchesStatus =
        statusFilter === "ALL" || product.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [products, search, statusFilter]);

  return (
    <Card className="gap-0 py-0">
      {/* Header dan Filter */}
      <CardHeader className="gap-4 border-b px-5 py-4">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <CardTitle>Daftar Produk</CardTitle>

            <CardDescription>
              Menampilkan {filteredProducts.length} dari {products.length}{" "}
              produk.
            </CardDescription>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />

              <Input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Cari produk..."
                className="pl-9 sm:w-64"
              />
            </div>

            <Select
              value={statusFilter}
              onValueChange={(value) => setStatusFilter(value ?? "ALL")}
            >
              <SelectTrigger className="w-full sm:w-44">
                <SelectValue placeholder="Pilih status" />
              </SelectTrigger>

              <SelectContent>
                {statusOptions.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </CardHeader>

      {/* Tabel Produk */}
      <CardContent className="p-0">
        <div className="overflow-x-auto">
          <Table className="min-w-280">
            <TableHeader>
              <TableRow>
                <TableHead className="px-5">Produk</TableHead>
                <TableHead>Kategori</TableHead>
                <TableHead>Target</TableHead>
                <TableHead>Harga</TableHead>
                <TableHead>Stok</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Varian</TableHead>
                <TableHead className="px-5 text-center">Aksi</TableHead>
              </TableRow>
            </TableHeader>

            <TableBody>
              {filteredProducts.length > 0 ? (
                filteredProducts.map((product) => (
                  <TableRow key={product.id}>
                    <TableCell className="px-5">
                      <div className="flex items-center gap-3">
                        <div className="flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-md border bg-muted">
                          {product.image ? (
                            <Image
                              src={product.image}
                              alt={product.name}
                              width={400}
                              height={400}
                              className="size-full object-cover"
                            />
                          ) : (
                            <ImageIcon className="size-5 text-muted-foreground" />
                          )}
                        </div>

                        <div className="min-w-0">
                          <p className="font-medium text-foreground">
                            {product.name}
                          </p>

                          <p className="mt-1 text-xs text-muted-foreground">
                            {product.slug}
                          </p>
                        </div>
                      </div>
                    </TableCell>

                    <TableCell>{product.category}</TableCell>

                    <TableCell>
                      {product.audiences.length > 0
                        ? product.audiences.join(", ")
                        : "—"}
                    </TableCell>

                    <TableCell className="whitespace-nowrap">
                      {formatPriceRange(product.minPrice, product.maxPrice)}
                    </TableCell>

                    <TableCell className="tabular-nums">
                      {product.totalStock.toLocaleString("id-ID")}
                    </TableCell>

                    <TableCell>
                      <Badge variant={statusVariants[product.status]}>
                        {statusLabels[product.status]}
                      </Badge>
                    </TableCell>

                    <TableCell className="text-right tabular-nums">
                      {product.variantCount}
                    </TableCell>

                    <TableCell className="px-5">
                      <div className="flex items-center justify-center gap-1">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          title="Detail produk"
                          aria-label={`Detail ${product.name}`}
                          onClick={() =>
                            router.push(`${basePath}/${product.id}`)
                          }
                        >
                          <Eye className="size-4" />
                        </Button>

                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          title="Edit produk"
                          aria-label={`Edit ${product.name}`}
                          onClick={() =>
                            router.push(`${basePath}/${product.id}/edit`)
                          }
                        >
                          <Pencil className="size-4" />
                        </Button>

                        {isOwner && (
                          <ProductDeleteButton
                            productId={product.id}
                            productName={product.name}
                            basePath={basePath}
                          />
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={8} className="h-48 text-center">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <div className="rounded-full bg-muted p-3">
                        <Search className="size-5 text-muted-foreground" />
                      </div>

                      <p className="font-medium">Produk tidak ditemukan</p>

                      <p className="text-sm text-muted-foreground">
                        Coba ubah kata kunci pencarian atau filter status.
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
