import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";

import { ProductVariantActivationButton } from "@/components/products/product-variant-activation-button";
import { ProductDeleteButton } from "@/components/products/product-delete-button";

import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

type ProductDetailPageProps = {
  productId: string;
  basePath: string;
};

const rupiahFormatter = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0,
});

const dateFormatter = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "long",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

function formatRupiah(value: number | string) {
  return rupiahFormatter.format(Number(value));
}

function formatDate(value: Date) {
  return dateFormatter.format(value);
}

const statusLabels: Record<string, string> = {
  ACTIVE: "Active",
  DRAFT: "Draft",
  INACTIVE: "Inactive",
  ARCHIVED: "Archived",
};

const statusStyles: Record<string, string> = {
  ACTIVE: "border-green-200 bg-green-50 text-green-700",
  DRAFT: "border-gray-200 bg-gray-100 text-gray-700",
  INACTIVE: "border-amber-200 bg-amber-50 text-amber-700",
  ARCHIVED: "border-red-200 bg-red-50 text-red-700",
};

export async function ProductDetailPage({
  productId,
  basePath,
}: ProductDetailPageProps) {
  if (!/^\d+$/.test(productId)) {
    notFound();
  }

  const product = await prisma.product.findUnique({
    where: {
      id: BigInt(productId),
    },
    include: {
      category: {
        select: {
          name: true,
        },
      },
      audiences: {
        include: {
          audience: {
            select: {
              name: true,
            },
          },
        },
      },
      images: {
        orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }],
      },
      variants: {
        orderBy: {
          createdAt: "asc",
        },
        include: {
          size: {
            select: {
              name: true,
            },
          },
          color: {
            select: {
              name: true,
              hexCode: true,
            },
          },
        },
      },
    },
  });

  if (!product) {
    notFound();
  }

  const isOwner = basePath === "/owner/products";

  const activeVariants = product.variants.filter((variant) => variant.isActive);

  const totalStock = activeVariants.reduce(
    (total, variant) => total + variant.stockQuantity,
    0,
  );

  const prices = activeVariants.map((variant) => Number(variant.price));

  const minimumPrice = prices.length ? Math.min(...prices) : 0;
  const maximumPrice = prices.length ? Math.max(...prices) : 0;

  return (
    <div className="space-y-6">
      {/* Header */}

      <div className="space-y-4">
        <Link
          href={basePath}
          className="inline-flex items-center text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          ← Kembali ke daftar Produk
        </Link>

        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5">
            <h1 className="text-2xl font-semibold tracking-tight">
              Detail Produk
            </h1>
            <p className="text-sm text-muted-foreground">
              Informasi lengkap produk WEARLY.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={`${basePath}/${product.id}/edit`}
              className="inline-flex h-9 items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium shadow-xs transition-colors hover:bg-accent hover:text-accent-foreground"
            >
              Edit Produk
            </Link>

            {isOwner && (
              <ProductDeleteButton
                productId={product.id.toString()}
                productName={product.name}
                basePath={basePath}
              />
            )}
          </div>
        </div>

        <Badge
          variant="outline"
          className={statusStyles[product.status] ?? statusStyles.DRAFT}
        >
          {statusLabels[product.status] ?? product.status}
        </Badge>
      </div>

      {/* Informasi Produk */}

      <div className="grid gap-6 lg:grid-cols-[360px_minmax(0,1fr)]">
        <Card className="h-fit">
          <CardHeader>
            <CardTitle>Foto Produk</CardTitle>
            <CardDescription>
              Gambar produk yang ditampilkan di katalog.
            </CardDescription>
          </CardHeader>

          <CardContent>
            {product.images.length > 0 ? (
              <div className="grid grid-cols-2 gap-3">
                {product.images.map((image) => (
                  <div
                    key={image.id.toString()}
                    className={`relative aspect-square overflow-hidden rounded-lg border ${
                      image.isPrimary ? "border-foreground" : "border-border"
                    }`}
                  >
                    <Image
                      src={image.imageUrl}
                      alt={product.name}
                      width={400}
                      height={400}
                      className="h-full w-full object-cover"
                    />

                    {image.isPrimary && (
                      <Badge className="absolute bottom-2 left-2 shadow-sm">
                        Foto Utama
                      </Badge>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex aspect-square items-center justify-center rounded-lg bg-muted text-sm text-muted-foreground">
                Tidak ada foto produk
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-xl">{product.name}</CardTitle>
            <CardDescription>
              Informasi dasar dan ringkasan produk.
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-6">
            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <p className="text-sm text-muted-foreground">Kategori</p>
                <p className="mt-1 text-sm font-medium">
                  {product.category.name}
                </p>
              </div>

              <div>
                <p className="text-sm text-muted-foreground">Brand</p>
                <p className="mt-1 text-sm font-medium">
                  {product.brand || "WEARLY"}
                </p>
              </div>

              <div>
                <p className="text-sm text-muted-foreground">Target Audiens</p>
                <p className="mt-1 text-sm font-medium">
                  {product.audiences
                    .map((item) => item.audience.name)
                    .join(", ") || "-"}
                </p>
              </div>

              <div>
                <p className="text-sm text-muted-foreground">Slug</p>
                <p className="mt-1 break-all text-sm font-medium">
                  {product.slug}
                </p>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div className="rounded-lg border bg-muted/30 p-4">
                <p className="text-xs text-muted-foreground">Total Stok</p>
                <p className="mt-1 text-xl font-semibold tabular-nums">
                  {totalStock}
                </p>
              </div>

              <div className="rounded-lg border bg-muted/30 p-4">
                <p className="text-xs text-muted-foreground">Varian Aktif</p>
                <p className="mt-1 text-xl font-semibold tabular-nums">
                  {activeVariants.length}
                </p>
              </div>

              <div className="rounded-lg border bg-muted/30 p-4">
                <p className="text-xs text-muted-foreground">Rentang Harga</p>
                <p className="mt-1 text-sm font-semibold">
                  {prices.length
                    ? minimumPrice === maximumPrice
                      ? formatRupiah(minimumPrice)
                      : `${formatRupiah(minimumPrice)} – ${formatRupiah(maximumPrice)}`
                    : "-"}
                </p>
              </div>
            </div>

            <div className="border-t pt-5">
              <p className="text-sm font-medium">Deskripsi</p>
              <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-muted-foreground">
                {product.description || "Tidak ada deskripsi produk."}
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Daftar Varian */}

      <Card className="gap-0 overflow-hidden">
        <CardHeader>
          <CardTitle>Daftar Varian Produk</CardTitle>
          <CardDescription>
            Informasi ukuran, warna, SKU, harga, dan stok setiap varian.
          </CardDescription>
        </CardHeader>

        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="pl-6">SKU</TableHead>
                  <TableHead>Ukuran</TableHead>
                  <TableHead>Warna</TableHead>
                  <TableHead>Harga</TableHead>
                  <TableHead>Stok</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="pr-6">Aksi</TableHead>
                </TableRow>
              </TableHeader>

              <TableBody>
                {product.variants.map((variant) => (
                  <TableRow key={variant.id.toString()}>
                    <TableCell className="whitespace-nowrap pl-6 font-medium">
                      {variant.sku}
                    </TableCell>

                    <TableCell className="whitespace-nowrap">
                      {variant.size.name}
                    </TableCell>

                    <TableCell className="whitespace-nowrap">
                      <span className="inline-flex items-center gap-2">
                        <span
                          className="size-4 rounded-full border border-border"
                          style={{
                            backgroundColor: variant.color.hexCode || "#FFFFFF",
                          }}
                        />
                        {variant.color.name}
                      </span>
                    </TableCell>

                    <TableCell className="whitespace-nowrap">
                      {formatRupiah(Number(variant.price))}
                    </TableCell>

                    <TableCell className="tabular-nums">
                      {variant.stockQuantity}
                    </TableCell>

                    <TableCell>
                      <Badge
                        variant="outline"
                        className={
                          variant.isActive
                            ? "border-green-200 bg-green-50 text-green-700"
                            : "border-gray-200 bg-gray-100 text-gray-600"
                        }
                      >
                        {variant.isActive ? "Aktif" : "Nonaktif"}
                      </Badge>
                    </TableCell>

                    <TableCell className="pr-6">
                      {!variant.isActive && (
                        <ProductVariantActivationButton
                          productId={product.id.toString()}
                          variantId={variant.id.toString()}
                        />
                      )}
                    </TableCell>
                  </TableRow>
                ))}

                {product.variants.length === 0 && (
                  <TableRow>
                    <TableCell
                      colSpan={7}
                      className="h-24 text-center text-muted-foreground"
                    >
                      Belum ada varian produk.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Informasi Waktu */}

      <Card>
        <CardHeader>
          <CardTitle>Informasi Waktu</CardTitle>
          <CardDescription>
            Riwayat pembuatan dan pembaruan produk.
          </CardDescription>
        </CardHeader>

        <CardContent className="grid gap-5 sm:grid-cols-2">
          <div>
            <p className="text-sm text-muted-foreground">Dibuat pada</p>
            <p className="mt-1 text-sm font-medium">
              {formatDate(product.createdAt)}
            </p>
          </div>

          <div>
            <p className="text-sm text-muted-foreground">Terakhir diperbarui</p>
            <p className="mt-1 text-sm font-medium">
              {formatDate(product.updatedAt)}
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
