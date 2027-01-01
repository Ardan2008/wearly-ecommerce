import { prisma } from "@/lib/prisma";

import { ReviewList } from "./review-list";

type ReviewManagementPageProps = {
  basePath: "/owner/reviews" | "/admin/reviews";
};

export async function ReviewManagementPage({
  basePath,
}: ReviewManagementPageProps) {
  const reviews = await prisma.review.findMany({
    orderBy: [
      { createdAt: "desc" },
      { id: "desc" },
    ],
    select: {
      id: true,
      rating: true,
      comment: true,
      status: true,
      createdAt: true,
      updatedAt: true,
      product: {
        select: {
          name: true,
          slug: true,
        },
      },
      user: {
        select: {
          name: true,
          email: true,
        },
      },
    },
  });

  const formattedReviews = reviews.map((review) => ({
    id: review.id.toString(),
    rating: review.rating,
    comment: review.comment,
    status: review.status,
    createdAt: review.createdAt.toISOString(),
    updatedAt: review.updatedAt.toISOString(),
    productName: review.product.name,
    productSlug: review.product.slug,
    customerName: review.user.name,
    customerEmail: review.user.email,
  }));

  return (
    <ReviewList
      reviews={formattedReviews}
      basePath={basePath}
    />
  );
}
