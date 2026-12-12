import Image from "next/image";
import Link from "next/link";
import { ArrowRight, PackageSearch, ShoppingBag } from "lucide-react";

import { prisma } from "@/lib/prisma";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
} from "@/components/ui/card";

const rupiahFormatter = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0,
});

export default async function ProductsPage() {
  const products = await prisma.product.findMany({
    where: {
      status: "ACTIVE",
      category: {
        isActive: true,
      },
      variants: {
        some: {
          isActive: true,
        },
      },
    },
    include: {
      category: {
        select: {
          name: true,
        },
      },
      images: {
        orderBy: [
          { isPrimary: "desc" },
          { sortOrder: "asc" },
        ],
        take: 1,
      },
      variants: {
        where: {
          isActive: true,
        },
        select: {
          price: true,
          stockQuantity: true,
        },
      },
    },
    orderBy: {
      createdAt: "desc",
    },
  });

  return (
    <main className="mx-auto min-h-screen max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Page Header */}
      <section className="mb-10 space-y-3">
        <div className="flex items-center gap-2 text-xs font-semibold tracking-[0.25em] text-muted-foreground">
          <ShoppingBag className="size-4" />
          WEARLY COLLECTION
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
              Semua Produk
            </h1>

            <p className="mt-2 max-w-lg text-sm leading-6 text-muted-foreground">
              Temukan pilihan fashion yang sesuai dengan kebutuhan
              dan gaya personalmu.
            </p>
          </div>

          <Badge variant="secondary" className="w-fit px-3 py-1.5">
            {products.length} Produk Tersedia
          </Badge>
        </div>
      </section>

      {/* Product List */}
      {products.length === 0 ? (
        <Card className="border-dashed shadow-none">
          <CardContent className="flex min-h-80 flex-col items-center justify-center px-6 py-16 text-center">
            <div className="mb-4 flex size-14 items-center justify-center rounded-full bg-muted">
              <PackageSearch className="size-7 text-muted-foreground" />
            </div>

            <h2 className="text-base font-semibold">
              Belum Ada Produk Tersedia
            </h2>

            <p className="mt-2 max-w-sm text-sm leading-6 text-muted-foreground">
              Saat ini belum ada produk yang dapat ditampilkan.
              Silakan kunjungi kembali nanti.
            </p>

            <Button
              nativeButton={false}
              render={<Link href="/" />}
              variant="outline"
              className="mt-6"
            >
              Kembali ke Beranda
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-2 gap-x-3 gap-y-8 sm:grid-cols-3 sm:gap-x-5 lg:grid-cols-4 lg:gap-x-6">
          {products.map((product) => {
            const prices = product.variants.map((variant) =>
              Number(variant.price)
            );

            const minimumPrice = Math.min(...prices);
            const maximumPrice = Math.max(...prices);

            const totalStock = product.variants.reduce(
              (total, variant) => total + variant.stockQuantity,
              0
            );

            const primaryImage = product.images[0]?.imageUrl;

            return (
              <Link
                key={product.id.toString()}
                href={`/products/${product.slug}`}
                className="group min-w-0 rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4"
              >
                <Card className="h-full gap-0 overflow-hidden border p-0 shadow-none transition-all duration-200 group-hover:-translate-y-1 group-hover:shadow-md">
                  {/* Product Image */}
                  <div className="relative aspect-3/4 overflow-hidden bg-muted">
                    {primaryImage ? (
                      <Image
                        src={primaryImage}
                        alt={product.name}
                        fill
                        sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                        className="object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    ) : (
                      <div className="flex h-full flex-col items-center justify-center gap-2 text-muted-foreground">
                        <PackageSearch className="size-8" />
                        <span className="text-xs">
                          Tidak ada gambar
                        </span>
                      </div>
                    )}

                    <div className="absolute left-2 top-2 sm:left-3 sm:top-3">
                      <Badge
                        variant="secondary"
                        className="bg-background/90 text-[10px] font-medium shadow-sm backdrop-blur-sm sm:text-xs"
                      >
                        {product.category.name}
                      </Badge>
                    </div>
                  </div>

                  {/* Product Information */}
                  <CardContent className="flex flex-1 flex-col gap-2 p-3 sm:p-4">
                    <h2 className="line-clamp-2 min-h-10 text-sm font-medium leading-5 transition-colors group-hover:text-muted-foreground sm:text-base">
                      {product.name}
                    </h2>

                    <p className="text-sm font-bold tracking-tight sm:text-base">
                      {minimumPrice === maximumPrice
                        ? rupiahFormatter.format(minimumPrice)
                        : `${rupiahFormatter.format(minimumPrice)} - ${rupiahFormatter.format(maximumPrice)}`}
                    </p>

                    <div className="mt-auto flex items-center gap-1.5 pt-1">
                      <span
                        className={`size-1.5 shrink-0 rounded-full ${
                          totalStock > 0 ? "bg-green-500" : "bg-red-500"
                        }`}
                      />

                      <span className="text-[11px] text-muted-foreground sm:text-xs">
                        {totalStock > 0
                          ? `Stok tersedia: ${totalStock}`
                          : "Stok habis"}
                      </span>
                    </div>

                    <div className="flex items-center justify-between border-t pt-3">
                      <span className="text-xs font-medium">
                        Lihat Produk
                      </span>

                      <ArrowRight className="size-4 text-muted-foreground transition-transform group-hover:translate-x-1 group-hover:text-foreground" />
                    </div>
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </div>
      )}
    </main>
  );
}
