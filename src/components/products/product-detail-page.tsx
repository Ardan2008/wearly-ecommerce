
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { ProductVariantActivationButton } from "@/components/products/product-variant-activation-button";
import { ProductDeleteButton } from "@/components/products/product-delete-button";
import { Button } from "@/components/ui/button";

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

  const activeVariants = product.variants.filter(
    (variant) => variant.isActive,
  );

  const totalStock = activeVariants.reduce(
    (total, variant) => total + variant.stockQuantity,
    0,
  );

  const prices = activeVariants.map((variant) => Number(variant.price));

  const minimumPrice = prices.length ? Math.min(...prices) : 0;
  const maximumPrice = prices.length ? Math.max(...prices) : 0;

  const statusStyles: Record<string, string> = {
    ACTIVE: "bg-green-50 text-green-700",
    DRAFT: "bg-gray-100 text-gray-700",
    INACTIVE: "bg-amber-50 text-amber-700",
    ARCHIVED: "bg-red-50 text-red-700",
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link
            href={basePath}
            className="text-sm text-gray-500 hover:text-gray-900"
          >
            ← Kembali ke daftar Produk
          </Link>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="text-2xl font-semibold text-gray-900">
                Detail Produk
              </h1>

              <p className="mt-1 text-sm text-gray-500">
                Informasi lengkap produk WEARLY.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Link href={`${basePath}/${product.id}/edit`}>
                <Button variant="outline">Edit Produk</Button>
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
        </div>

        <span
          className={`rounded-full px-3 py-1.5 text-xs font-medium ${
            statusStyles[product.status] ?? "bg-gray-100 text-gray-700"
          }`}
        >
          {product.status}
        </span>
      </div>

      <div className="grid gap-6 lg:grid-cols-[360px_minmax(0,1fr)]">
        <section className="rounded-xl border border-gray-200 bg-white p-4">
          <h2 className="mb-4 font-semibold text-gray-900">Foto Produk</h2>

          {product.images.length > 0 ? (
            <div className="grid grid-cols-2 gap-3">
              {product.images.map((image) => (
                <div
                  key={image.id.toString()}
                  className={`relative aspect-square overflow-hidden rounded-lg border ${
                    image.isPrimary ? "border-gray-900" : "border-gray-200"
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
                    <span className="absolute bottom-2 left-2 rounded bg-white px-2 py-1 text-xs font-medium text-gray-900 shadow">
                      Foto Utama
                    </span>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="flex aspect-square items-center justify-center rounded-lg bg-gray-50 text-sm text-gray-400">
              Tidak ada foto produk
            </div>
          )}
        </section>

        <section className="space-y-6 rounded-xl border border-gray-200 bg-white p-5">
          <div>
            <p className="text-sm text-gray-500">Nama Produk</p>
            <h2 className="mt-1 text-xl font-semibold text-gray-900">
              {product.name}
            </h2>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <p className="text-sm text-gray-500">Kategori</p>
              <p className="mt-1 font-medium text-gray-900">
                {product.category.name}
              </p>
            </div>

            <div>
              <p className="text-sm text-gray-500">Brand</p>
              <p className="mt-1 font-medium text-gray-900">
                {product.brand || "WEARLY"}
              </p>
            </div>

            <div>
              <p className="text-sm text-gray-500">Target Audiens</p>
              <p className="mt-1 font-medium text-gray-900">
                {product.audiences
                  .map((item) => item.audience.name)
                  .join(", ") || "-"}
              </p>
            </div>

            <div>
              <p className="text-sm text-gray-500">Slug</p>
              <p className="mt-1 break-all font-medium text-gray-900">
                {product.slug}
              </p>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-lg bg-gray-50 p-4">
              <p className="text-xs text-gray-500">Total Stok</p>
              <p className="mt-1 text-xl font-semibold text-gray-900">
                {totalStock}
              </p>
            </div>

            <div className="rounded-lg bg-gray-50 p-4">
              <p className="text-xs text-gray-500">Jumlah Varian Aktif</p>
              <p className="mt-1 text-xl font-semibold text-gray-900">
                {activeVariants.length}
              </p>
            </div>

            <div className="rounded-lg bg-gray-50 p-4">
              <p className="text-xs text-gray-500">Rentang Harga</p>
              <p className="mt-1 text-sm font-semibold text-gray-900">
                {prices.length
                  ? minimumPrice === maximumPrice
                    ? formatRupiah(minimumPrice)
                    : `${formatRupiah(minimumPrice)} – ${formatRupiah(maximumPrice)}`
                  : "-"}
              </p>
            </div>
          </div>

          <div>
            <p className="text-sm text-gray-500">Deskripsi</p>
            <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-gray-700">
              {product.description || "Tidak ada deskripsi produk."}
            </p>
          </div>
        </section>
      </div>

      <section className="overflow-hidden rounded-xl border border-gray-200 bg-white">
        <div className="border-b border-gray-200 p-5">
          <h2 className="font-semibold text-gray-900">Daftar Varian Produk</h2>
          <p className="mt-1 text-sm text-gray-500">
            Informasi ukuran, warna, SKU, harga, dan stok setiap varian.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-50 text-xs text-gray-500">
              <tr>
                <th className="px-5 py-3 font-medium">SKU</th>
                <th className="px-5 py-3 font-medium">Ukuran</th>
                <th className="px-5 py-3 font-medium">Warna</th>
                <th className="px-5 py-3 font-medium">Harga</th>
                <th className="px-5 py-3 font-medium">Stok</th>
                <th className="px-5 py-3 font-medium">Status</th>
                <th className="px-5 py-3 font-medium">Aksi</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-gray-100">
              {product.variants.map((variant) => (
                <tr key={variant.id.toString()}>
                  <td className="whitespace-nowrap px-5 py-4 font-medium text-gray-900">
                    {variant.sku}
                  </td>

                  <td className="whitespace-nowrap px-5 py-4 text-gray-700">
                    {variant.size.name}
                  </td>

                  <td className="whitespace-nowrap px-5 py-4 text-gray-700">
                    <span className="inline-flex items-center gap-2">
                      <span
                        className="h-4 w-4 rounded-full border border-gray-300"
                        style={{
                          backgroundColor: variant.color.hexCode || "#FFFFFF",
                        }}
                      />
                      {variant.color.name}
                    </span>
                  </td>

                  <td className="whitespace-nowrap px-5 py-4 text-gray-700">
                    {formatRupiah(Number(variant.price))}
                  </td>

                  <td className="px-5 py-4 text-gray-700">
                    {variant.stockQuantity}
                  </td>

                  <td className="px-5 py-4">
                    <span
                      className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                        variant.isActive
                          ? "bg-green-50 text-green-700"
                          : "bg-gray-100 text-gray-600"
                      }`}
                    >
                      {variant.isActive ? "Aktif" : "Nonaktif"}
                    </span>
                  </td>

                  <td className="px-5 py-4">
                    {!variant.isActive && (
                      <ProductVariantActivationButton
                        productId={product.id.toString()}
                        variantId={variant.id.toString()}
                      />
                    )}
                  </td>
                </tr>
              ))}

              {product.variants.length === 0 && (
                <tr>
                  <td
                    colSpan={7}
                    className="px-5 py-10 text-center text-gray-500"
                  >
                    Belum ada varian produk.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section className="grid gap-4 rounded-xl border border-gray-200 bg-white p-5 sm:grid-cols-2">
        <div>
          <p className="text-sm text-gray-500">Dibuat pada</p>
          <p className="mt-1 text-sm font-medium text-gray-900">
            {formatDate(product.createdAt)}
          </p>
        </div>

        <div>
          <p className="text-sm text-gray-500">Terakhir diperbarui</p>
          <p className="mt-1 text-sm font-medium text-gray-900">
            {formatDate(product.updatedAt)}
          </p>
        </div>
      </section>
    </div>
  );
}
