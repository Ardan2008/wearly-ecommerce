import Image from "next/image";
import Link from "next/link";

import { prisma } from "@/lib/prisma";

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
    <main className="mx-auto min-h-screen max-w-7xl px-6 py-10">
      <div className="mb-8">
        <p className="text-sm font-medium tracking-widest text-neutral-500">
          WEARLY COLLECTION
        </p>

        <h1 className="mt-2 text-3xl font-semibold tracking-tight">
          Semua Produk
        </h1>

        <p className="mt-2 text-sm text-neutral-500">
          Temukan pilihan fashion yang sesuai dengan gayamu.
        </p>
      </div>

      <div className="mb-6 flex items-center justify-between">
        <p className="text-sm text-neutral-600">
          {products.length} produk tersedia
        </p>
      </div>

      {products.length === 0 ? (
        <div className="rounded-xl border border-dashed py-20 text-center">
          <h2 className="font-medium">
            Belum ada produk tersedia
          </h2>
          <p className="mt-2 text-sm text-neutral-500">
            Produk akan ditampilkan di sini setelah tersedia.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-4">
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
                className="group min-w-0"
              >
                <div className="relative aspect-[3/4] overflow-hidden rounded-lg bg-neutral-100">
                  {primaryImage ? (
                    <Image
                      src={primaryImage}
                      alt={product.name}
                      fill
                      sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                      className="object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-sm text-neutral-400">
                      Tidak ada gambar
                    </div>
                  )}
                </div>

                <div className="mt-3 space-y-1">
                  <p className="text-xs text-neutral-500">
                    {product.category.name}
                  </p>

                  <h2 className="line-clamp-2 text-sm font-medium text-neutral-900 group-hover:text-neutral-600">
                    {product.name}
                  </h2>

                  <p className="text-sm font-semibold">
                    {minimumPrice === maximumPrice
                      ? rupiahFormatter.format(minimumPrice)
                      : `${rupiahFormatter.format(minimumPrice)} - ${rupiahFormatter.format(maximumPrice)}`}
                  </p>

                  <p className="text-xs text-neutral-500">
                    {totalStock > 0
                      ? `Stok tersedia: ${totalStock}`
                      : "Stok habis"}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </main>
  );
}
