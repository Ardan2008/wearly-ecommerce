"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Plus, Pencil, Search } from "lucide-react";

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

import { CategoryStatusButton } from "./category-status-button";
import { CategoryDeleteButton } from "./category-delete-button";

type CategoryItem = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  isActive: boolean;
  sortOrder: number;
  parentName: string | null;
  productCount: number;
  childCount: number;
};

type CategoryListProps = {
  categories: CategoryItem[];
  basePath: "/owner/categories" | "/admin/categories";
  canDelete: boolean;
};

export function CategoryList({
  categories,
  basePath,
  canDelete,
}: CategoryListProps) {
  const [search, setSearch] = useState("");

  const filteredCategories = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    if (!keyword) return categories;

    return categories.filter((category) =>
      [
        category.name,
        category.slug,
        category.parentName ?? "",
      ].some((value) => value.toLowerCase().includes(keyword)),
    );
  }, [categories, search]);

  const activeCount = categories.filter(
    (category) => category.isActive,
  ).length;

  const totalProducts = categories.reduce(
    (total, category) => total + category.productCount,
    0,
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Kategori Produk
          </h1>

          <p className="mt-1 text-sm text-muted-foreground">
            Kelola kategori dan subkategori produk WEARLY.
          </p>
        </div>

        <Button
          nativeButton={false}
          render={
            <Link href={`${basePath}/new`} />
          }
        >
          <Plus className="size-4" />
          Tambah Kategori
        </Button>
      </div>

      {/* Statistik */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-muted-foreground">
              Total Kategori
            </p>
            <p className="mt-2 text-2xl font-semibold tabular-nums">
              {categories.length}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-muted-foreground">
              Kategori Aktif
            </p>
            <p className="mt-2 text-2xl font-semibold tabular-nums">
              {activeCount}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-muted-foreground">
              Total Produk Terhubung
            </p>
            <p className="mt-2 text-2xl font-semibold tabular-nums">
              {totalProducts}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Daftar Kategori */}
      <Card className="gap-0 overflow-hidden py-0">
        <CardHeader className="border-b py-5">
          <CardTitle>Daftar Kategori</CardTitle>
          <CardDescription>
            Daftar seluruh kategori dan subkategori produk.
          </CardDescription>

          <div className="relative mt-2 max-w-sm">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />

            <Input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Cari nama atau slug kategori..."
              className="pl-9"
            />
          </div>
        </CardHeader>

        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Kategori</TableHead>
                  <TableHead>Kategori Induk</TableHead>
                  <TableHead>Produk</TableHead>
                  <TableHead>Subkategori</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Aksi</TableHead>
                </TableRow>
              </TableHeader>

              <TableBody>
                {filteredCategories.map((category) => (
                  <TableRow key={category.id}>
                    <TableCell>
                      <div className="font-medium">
                        {category.parentName ? "↳ " : ""}
                        {category.name}
                      </div>

                      <p className="mt-1 text-xs text-muted-foreground">
                        /{category.slug}
                      </p>
                    </TableCell>

                    <TableCell className="text-muted-foreground">
                      {category.parentName ?? "Kategori utama"}
                    </TableCell>

                    <TableCell className="tabular-nums">
                      {category.productCount}
                    </TableCell>

                    <TableCell className="tabular-nums">
                      {category.childCount}
                    </TableCell>

                    <TableCell>
                      <Badge
                        variant={category.isActive ? "secondary" : "destructive"}
                      >
                        {category.isActive ? "Aktif" : "Nonaktif"}
                      </Badge>
                    </TableCell>

                    <TableCell>
                      <div className="flex justify-end gap-2">
                        <Button
                          nativeButton={false}
                          render={
                            <Link
                              href={`${basePath}/${category.id}/edit`}
                            />
                          }
                          variant="outline"
                          size="icon"
                          title="Edit kategori"
                          aria-label={`Edit ${category.name}`}
                        >
                          <Pencil className="size-4" />
                        </Button>

                        <CategoryStatusButton
                          categoryId={category.id}
                          isActive={category.isActive}
                        />

                        {canDelete && (
                          <CategoryDeleteButton
                            categoryId={category.id}
                            categoryName={category.name}
                          />
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}

                {filteredCategories.length === 0 && (
                  <TableRow>
                    <TableCell
                      colSpan={6}
                      className="h-32 text-center text-muted-foreground"
                    >
                      {categories.length === 0
                        ? "Belum ada kategori. Tambahkan kategori pertama."
                        : "Kategori tidak ditemukan."}
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>

        <div className="border-t px-5 py-3 text-xs text-muted-foreground">
          Menampilkan {filteredCategories.length} dari{" "}
          {categories.length} kategori
        </div>
      </Card>
    </div>
  );
}
