import Image from "next/image";
import { ImageIcon, Star, Video } from "lucide-react";

type ProductReviewsProps = {
  averageRating: number;
  totalReviews: number;
  ratingDistribution: {
    rating: number;
    count: number;
  }[];
  reviews: {
    rating: number;
    comment: string | null;
    createdAt: string;
    media: {
      id: string;
      type: "IMAGE" | "VIDEO";
      url: string;
      format: string | null;
    }[];
  }[];
};

export function ProductReviews({
  averageRating,
  totalReviews,
  ratingDistribution,
  reviews,
}: ProductReviewsProps) {
  return (
    <section className="mt-16 border-t border-neutral-200 pt-10">
      <div className="mb-8">
        <h2 className="text-2xl font-bold tracking-tight text-neutral-900">
          Ulasan Pelanggan
        </h2>
        <p className="mt-2 text-sm text-neutral-500">
          Pengalaman pelanggan setelah menggunakan produk WEARLY.
        </p>
      </div>

      {totalReviews === 0 ? (
        <div className="rounded-2xl border border-neutral-200 px-6 py-10 text-center">
          <Star className="mx-auto size-8 text-neutral-300" />
          <p className="mt-3 font-semibold text-neutral-900">
            Belum ada ulasan
          </p>
          <p className="mt-1 text-sm text-neutral-500">
            Jadilah pelanggan pertama yang memberikan ulasan produk ini.
          </p>
        </div>
      ) : (
        <div className="grid gap-8 md:grid-cols-[240px_1fr]">
          <div className="rounded-2xl border border-neutral-200 p-5">
            <p className="text-4xl font-bold tabular-nums text-neutral-900">
              {averageRating.toFixed(1)}
              <span className="text-lg text-neutral-400">/5</span>
            </p>

            <div className="mt-2 flex items-center gap-1">
              {Array.from({ length: 5 }, (_, index) => (
                <Star
                  key={index}
                  className={`size-4 ${
                    index < Math.round(averageRating)
                      ? "fill-amber-400 text-amber-400"
                      : "text-neutral-200"
                  }`}
                />
              ))}
            </div>

            <p className="mt-2 text-xs text-neutral-500">
              Berdasarkan {totalReviews} ulasan
            </p>

            <div className="mt-6 space-y-3">
              {[5, 4, 3, 2, 1].map((rating) => {
                const count =
                  ratingDistribution.find(
                    (item) => item.rating === rating,
                  )?.count ?? 0;

                const percentage =
                  totalReviews > 0 ? (count / totalReviews) * 100 : 0;

                return (
                  <div
                    key={rating}
                    className="flex items-center gap-2 text-xs"
                  >
                    <span className="w-3 text-neutral-600">
                      {rating}
                    </span>
                    <Star className="size-3 fill-amber-400 text-amber-400" />
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-neutral-100">
                      <div
                        className="h-full rounded-full bg-amber-400"
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                    <span className="w-5 text-right text-neutral-500">
                      {count}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="divide-y divide-neutral-200">
            {reviews.map((review, index) => (
              <article
                key={`${review.createdAt}-${index}`}
                className="py-5 first:pt-0"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-neutral-900">
                      Pelanggan WEARLY
                    </p>
                    <div className="mt-1 flex items-center gap-1">
                      {Array.from({ length: 5 }, (_, starIndex) => (
                        <Star
                          key={starIndex}
                          className={`size-3.5 ${
                            starIndex < review.rating
                              ? "fill-amber-400 text-amber-400"
                              : "text-neutral-200"
                          }`}
                        />
                      ))}
                    </div>
                  </div>

                  <time className="text-xs text-neutral-400">
                    {review.createdAt}
                  </time>
                </div>

                {review.comment && (
                  <p className="mt-3 whitespace-pre-line text-sm leading-7 text-neutral-600">
                    {review.comment}
                  </p>
                )}

                {review.media.length > 0 && (
                  <div className="mt-4">
                    <p className="mb-3 flex items-center gap-2 text-xs font-medium text-neutral-500">
                      <ImageIcon className="size-3.5" />
                      Foto dan video ulasan
                    </p>

                    <div className="flex flex-wrap gap-3">
                      {review.media.map((media) =>
                        media.type === "IMAGE" ? (
                          <a
                            key={media.id}
                            href={media.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="relative block size-24 overflow-hidden rounded-xl border border-neutral-200 bg-neutral-50 sm:size-28"
                          >
                            <Image
                              src={media.url}
                              alt="Foto ulasan pelanggan"
                              fill
                              unoptimized
                              sizes="112px"
                              className="object-cover transition-transform hover:scale-105"
                            />
                          </a>
                        ) : (
                          <div
                            key={media.id}
                            className="w-full max-w-xs overflow-hidden rounded-xl border border-neutral-200 bg-black"
                          >
                            <video
                              src={media.url}
                              controls
                              preload="metadata"
                              playsInline
                              className="aspect-video w-full"
                            >
                              Browser Anda tidak mendukung pemutaran video.
                            </video>
                            <p className="flex items-center gap-2 px-3 py-2 text-xs text-neutral-500">
                              <Video className="size-3.5" />
                              Video ulasan
                            </p>
                          </div>
                        ),
                      )}
                    </div>
                  </div>
                )}
              </article>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
