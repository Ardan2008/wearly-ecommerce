import { notFound } from "next/navigation";

import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { ProductDetail } from "@/components/store/product-detail";

type ProductDetailPageProps = {
  params: Promise<{ slug: string }>;
};

export default async function ProductDetailPage({
  params,
}: ProductDetailPageProps) {
  const { slug } = await params;

  const product = await prisma.product.findFirst({
    where: {
      slug,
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
        where: {
          isActive: true,
        },
        orderBy: {
          price: "asc",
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
      },
    },
  });

  if (!product) {
    notFound();
  }

  const session = await auth();
  const sessionUserId = session?.user?.id;

  let isWishlisted = false;

  if (sessionUserId && /^[1-9]\d*$/.test(sessionUserId)) {
    const wishlistItem = await prisma.wishlistItem.findFirst({
      where: {
        productId: product.id,
        wishlist: {
          userId: BigInt(sessionUserId),
        },
      },
      select: {
        id: true,
      },
    });

    isWishlisted = Boolean(wishlistItem);
  }

  return (
    <ProductDetail
      isWishlisted={isWishlisted}
      product={{
        id: product.id.toString(),
        name: product.name,
        slug: product.slug,
        description: product.description,
        brand: product.brand,
        category: product.category.name,
        audiences: product.audiences.map(
          (item) => item.audience.name,
        ),
        images: product.images.map((image) => ({
          id: image.id.toString(),
          imageUrl: image.imageUrl,
          isPrimary: image.isPrimary,
        })),
        variants: product.variants.map((variant) => ({
          id: variant.id.toString(),
          sku: variant.sku,
          price: Number(variant.price),
          stockQuantity: variant.stockQuantity,
          size: {
            id: variant.size.id.toString(),
            name: variant.size.name,
          },
          color: {
            id: variant.color.id.toString(),
            name: variant.color.name,
            hexCode: variant.color.hexCode,
          },
        })),
      }}
    />
  );
}
