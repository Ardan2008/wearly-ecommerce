import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";

import { prisma } from "@/lib/prisma";
import { ProductEditForm } from "./product-edit-form";

type ProductEditPageProps = {
  productId: string;
  basePath: string;
  role: "OWNER" | "ADMIN";
};

export async function ProductEditPage({
  productId,
  basePath,
  role,
}: ProductEditPageProps) {
  if (!/^[1-9]\d*$/.test(productId)) {
    notFound();
  }

  const product = await prisma.product.findUnique({
    where: {
      id: BigInt(productId),
    },
    include: {
      audiences: {
        include: {
          audience: {
            select: {
              id: true,
            },
          },
        },
      },
      images: {
        orderBy: {
          sortOrder: "asc",
        },
      },

      variants: {
        where: {
          isActive: true,
        },
        include: {
          size: {
            select: {
              id: true,
              name: true,
            },
          },
          color: {
            select: {
              id: true,
              name: true,
              hexCode: true,
            },
          },
        },
        orderBy: {
          id: "asc",
        },
      },
    },
  });

  if (!product) {
    notFound();
  }

  const sizeIds = product.variants.map((variant) => variant.sizeId);
  const colorIds = product.variants.map((variant) => variant.colorId);

  const [categories, audiences, sizes, colors] = await Promise.all([
    prisma.category.findMany({
      where: {
        OR: [{ isActive: true }, { id: product.categoryId }],
      },
      select: {
        id: true,
        name: true,
      },
      orderBy: {
        name: "asc",
      },
    }),

    prisma.audience.findMany({
      select: {
        id: true,
        name: true,
      },
      orderBy: {
        name: "asc",
      },
    }),

    prisma.size.findMany({
      where: {
        OR: [{ isActive: true }, { id: { in: sizeIds } }],
      },
      select: {
        id: true,
        name: true,
        sortOrder: true,
      },
      orderBy: {
        sortOrder: "asc",
      },
    }),

    prisma.color.findMany({
      where: {
        OR: [{ isActive: true }, { id: { in: colorIds } }],
      },
      select: {
        id: true,
        name: true,
        hexCode: true,
      },
      orderBy: {
        name: "asc",
      },
    }),
  ]);

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <Link
          href={`${basePath}/${product.id}`}
          className="mb-7 inline-flex items-center gap-2 text-sm text-neutral-600 transition hover:text-neutral-900"
        >
          <ChevronLeft className="h-4 w-4" />
          Kembali ke Detail Produk
        </Link>

        <h1 className="text-2xl font-semibold tracking-tight text-neutral-900">
          Edit Produk
        </h1>

        <p className="mt-1 text-sm text-neutral-500">
          Perbarui informasi produk {product.name}.
        </p>
      </div>

      <ProductEditForm
        role={role}
        basePath={basePath}
        product={{
          id: product.id.toString(),
          name: product.name,
          categoryId: product.categoryId.toString(),
          description: product.description ?? "",
          audiences: product.audiences.map((item) =>
            item.audience.id.toString(),
          ),
          images: product.images.map((image) => ({
            imageUrl: image.imageUrl,
            isPrimary: image.isPrimary,
          })),
          variants: product.variants.map((variant) => ({
            id: variant.id.toString(),
            sizeId: variant.sizeId.toString(),
            colorId: variant.colorId.toString(),
            sku: variant.sku,
            price: variant.price.toString(),
            stockQuantity: variant.stockQuantity.toString(),
          })),
          status: product.status,
        }}
        categories={categories.map((item) => ({
          id: item.id.toString(),
          name: item.name,
        }))}
        audiences={audiences.map((item) => ({
          id: item.id.toString(),
          name: item.name,
        }))}
        sizes={sizes.map((item) => ({
          id: item.id.toString(),
          name: item.name,
        }))}
        colors={colors.map((item) => ({
          id: item.id.toString(),
          name: item.name,
          hexCode: item.hexCode,
        }))}
      />
    </div>
  );
}
