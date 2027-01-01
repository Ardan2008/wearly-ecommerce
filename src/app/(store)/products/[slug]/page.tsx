import { notFound } from "next/navigation";

import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { ProductDetail } from "@/components/store/product-detail";
import { ProductReviews } from "@/components/store/product-reviews";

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

  const reviewWhere = {
    productId: product.id,
    status: "PUBLISHED" as const,
  };

  const [reviewAggregate, ratingGroups, latestReviews] =
    await Promise.all([
      prisma.review.aggregate({
        where: reviewWhere,
        _avg: {
          rating: true,
        },
        _count: {
          _all: true,
        },
      }),
      prisma.review.groupBy({
        by: ["rating"],
        where: reviewWhere,
        _count: {
          _all: true,
        },
      }),
      prisma.review.findMany({
        where: reviewWhere,
        orderBy: {
          createdAt: "desc",
        },
        take: 10,
        select: {
          rating: true,
          comment: true,
          createdAt: true,
          media: {
            orderBy: {
              createdAt: "asc",
            },
            select: {
              id: true,
              type: true,
              url: true,
              format: true,
            },
          },
        },
      }),
    ]);

  const totalReviews = reviewAggregate._count._all;
  const averageRating = reviewAggregate._avg.rating ?? 0;

  const ratingDistribution = ratingGroups.map((group) => ({
    rating: group.rating,
    count: group._count._all,
  }));

  const formattedReviews = latestReviews.map((review) => ({
    rating: review.rating,
    comment: review.comment,
    createdAt: new Intl.DateTimeFormat("id-ID", {
      day: "numeric",
      month: "long",
      year: "numeric",
    }).format(review.createdAt),
    media: review.media.map((media) => ({
      id: media.id.toString(),
      type: media.type,
      url: media.url,
      format: media.format,
    })),
  }));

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
    <>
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

      <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
        <ProductReviews
          averageRating={averageRating}
          totalReviews={totalReviews}
          ratingDistribution={ratingDistribution}
          reviews={formattedReviews}
        />
      </div>
    </>
  );
}
