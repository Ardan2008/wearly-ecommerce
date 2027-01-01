"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, LoaderCircle } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";

import { setReviewStatusAction } from "./review-actions";

type ReviewRowActionsProps = {
  reviewId: string;
  status: "PUBLISHED" | "HIDDEN" | "REPORTED";
  productName: string;
  basePath: "/owner/reviews" | "/admin/reviews";
};

export function ReviewRowActions({
  reviewId,
  status,
  productName,
}: ReviewRowActionsProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const targetStatus = status === "PUBLISHED" ? "HIDDEN" : "PUBLISHED";

  function handleStatusChange() {
    if (status === "REPORTED") {
      return;
    }

    startTransition(async () => {
      try {
        const result = await setReviewStatusAction(
          reviewId,
          targetStatus,
        );

        if (!result.success) {
          toast.error(
            result.error ?? "Gagal memperbarui status ulasan.",
          );
          return;
        }

        toast.success(
          targetStatus === "HIDDEN"
            ? "Ulasan berhasil disembunyikan."
            : "Ulasan berhasil dipublikasikan kembali.",
        );

        router.refresh();
      } catch {
        toast.error("Terjadi kesalahan saat memperbarui ulasan.");
      }
    });
  }

  if (status === "REPORTED") {
    return (
      <Button
        type="button"
        variant="ghost"
        size="icon"
        disabled
        title="Ulasan dilaporkan dan belum dapat dimoderasi"
      >
        <EyeOff className="size-4" />
      </Button>
    );
  }

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      disabled={isPending}
      onClick={handleStatusChange}
      title={
        status === "PUBLISHED"
          ? `Sembunyikan ulasan ${productName}`
          : `Publikasikan ulasan ${productName}`
      }
    >
      {isPending ? (
        <LoaderCircle className="size-4 animate-spin" />
      ) : status === "PUBLISHED" ? (
        <EyeOff className="size-4" />
      ) : (
        <Eye className="size-4" />
      )}
    </Button>
  );
}
