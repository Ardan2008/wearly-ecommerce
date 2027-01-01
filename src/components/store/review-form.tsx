"use client";

import { useState, useTransition, type FormEvent } from "react";
import { LoaderCircle, Star } from "lucide-react";
import { toast } from "sonner";

import { saveReviewAction } from "@/app/(account)/account/orders/[id]/review-actions";
import { Button } from "@/components/ui/button";

type ReviewFormProps = {
  orderItemId: string;
  initialRating?: number;
  initialComment?: string;
};

export function ReviewForm({
  orderItemId,
  initialRating = 5,
  initialComment = "",
}: ReviewFormProps) {
  const [rating, setRating] = useState(initialRating);
  const [comment, setComment] = useState(initialComment);
  const [isPending, startTransition] = useTransition();

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (isPending) return;

    startTransition(async () => {
      try {
        const result = await saveReviewAction(
          orderItemId,
          rating,
          comment,
        );

        if (result.success) {
          setComment("");
          toast.success(result.message);
        } else {
          toast.error(result.message);
        }
      } catch {
        toast.error("Terjadi kesalahan saat menyimpan ulasan.");
      }
    });
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="mt-4 space-y-4 rounded-xl border border-border/70 bg-muted/20 p-4"
    >
      <div className="space-y-2">
        <p className="text-sm font-semibold">Berikan Penilaian</p>

        <div
          className="flex items-center gap-1"
          role="group"
          aria-label="Pilih rating produk"
        >
          {Array.from({ length: 5 }, (_, index) => {
            const value = index + 1;
            const isActive = value <= rating;

            return (
              <button
                key={value}
                type="button"
                disabled={isPending}
                onClick={() => setRating(value)}
                aria-label={`${value} dari 5 bintang`}
                aria-pressed={rating === value}
                className="rounded-md p-1 transition-colors hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Star
                  className={`size-7 ${
                    isActive
                      ? "fill-amber-400 text-amber-400"
                      : "text-muted-foreground"
                  }`}
                />
              </button>
            );
          })}

          <span className="ml-2 text-sm text-muted-foreground">
            {rating}/5
          </span>
        </div>
      </div>

      <div className="space-y-2">
        <label
          htmlFor={`review-comment-${orderItemId}`}
          className="text-sm font-semibold"
        >
          Komentar (Opsional)
        </label>

        <textarea
          id={`review-comment-${orderItemId}`}
          value={comment}
          onChange={(event) => setComment(event.target.value)}
          placeholder="Bagaimana pengalamanmu menggunakan produk ini?"
          maxLength={1000}
          rows={4}
          disabled={isPending}
          className="w-full resize-y rounded-xl border border-input bg-background px-3 py-2 text-sm shadow-none outline-none transition-colors placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30 disabled:cursor-not-allowed disabled:opacity-50"
        />

        <p className="text-right text-xs text-muted-foreground">
          {comment.length}/1.000 karakter
        </p>
      </div>

      <Button
        type="submit"
        disabled={isPending}
        className="w-full sm:w-auto"
      >
        {isPending ? (
          <>
            <LoaderCircle className="size-4 animate-spin" />
            Menyimpan...
          </>
        ) : (
          "Simpan Ulasan"
        )}
      </Button>
    </form>
  );
}
