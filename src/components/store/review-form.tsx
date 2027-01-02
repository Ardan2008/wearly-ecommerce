"use client";

import Image from "next/image";
import {
  useRef,
  useState,
  useTransition,
  type FormEvent,
} from "react";
import {
  ImagePlus,
  LoaderCircle,
  Star,
  Trash2,
  Video,
} from "lucide-react";
import { toast } from "sonner";

import {
  attachReviewMediaAction,
  deleteReviewMediaAction,
  saveReviewAction,
} from "@/app/(account)/account/orders/[id]/review-actions";
import { Button } from "@/components/ui/button";

type ReviewMediaValue = {
  id: string;
  type: "IMAGE" | "VIDEO";
  url: string;
  format: string | null;
  bytes: number;
};

type ReviewFormProps = {
  orderItemId: string;
  initialReviewId?: string;
  initialMedia?: ReviewMediaValue[];
  initialRating?: number;
  initialComment?: string;
};

type CloudinarySignature = {
  timestamp: number;
  folder: string;
  signature: string;
  cloudName: string;
  apiKey: string;
  allowedFormats: string;
  resourceType: "image" | "video";
  publicId: string;
};

type CloudinaryUploadResult = {
  public_id: string;
  secure_url: string;
  format: string;
  bytes: number;
};

const MAX_IMAGE_SIZE = 5 * 1024 * 1024;
const MAX_VIDEO_SIZE = 50 * 1024 * 1024;

const IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
];

const VIDEO_TYPES = [
  "video/mp4",
  "video/webm",
];

export function ReviewForm({
  orderItemId,
  initialReviewId,
  initialMedia = [],
  initialRating = 5,
  initialComment = "",
}: ReviewFormProps) {
  const [rating, setRating] = useState(initialRating);
  const [comment, setComment] = useState(initialComment);
  const [reviewId, setReviewId] = useState(initialReviewId);
  const [media, setMedia] = useState(initialMedia);
  const isEditingReview = Boolean(initialReviewId);
  const [isPending, startTransition] = useTransition();

  const imageInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);

  const imageCount = media.filter(
    (item) => item.type === "IMAGE",
  ).length;

  const videoCount = media.filter(
    (item) => item.type === "VIDEO",
  ).length;

  async function ensureReviewId(): Promise<string | null> {
    if (reviewId) return reviewId;

    const result = await saveReviewAction(
      orderItemId,
      rating,
      comment,
    );

    if (!result.success || !result.reviewId) {
      toast.error(result.message);
      return null;
    }

    setReviewId(result.reviewId);
    toast.success(result.message);

    return result.reviewId;
  }

  async function uploadSingleFile(
    file: File,
    mediaType: "IMAGE" | "VIDEO",
    currentReviewId: string,
  ) {
    const query = new URLSearchParams({
      type: "review-media",
      reviewId: currentReviewId,
      mediaType,
    });

    const signatureResponse = await fetch(
      `/api/cloudinary/signature?${query.toString()}`,
    );

    const signatureData =
      (await signatureResponse.json()) as CloudinarySignature & {
        message?: string;
      };

    if (!signatureResponse.ok) {
      throw new Error(
        signatureData.message || "Gagal menyiapkan upload media.",
      );
    }

    const uploadForm = new FormData();

    uploadForm.append("file", file);
    uploadForm.append("api_key", signatureData.apiKey);
    uploadForm.append(
      "timestamp",
      String(signatureData.timestamp),
    );
    uploadForm.append("folder", signatureData.folder);
    uploadForm.append(
      "allowed_formats",
      signatureData.allowedFormats,
    );
    uploadForm.append("public_id", signatureData.publicId);
    uploadForm.append("signature", signatureData.signature);

    const uploadResponse = await fetch(
      `https://api.cloudinary.com/v1_1/${signatureData.cloudName}/${signatureData.resourceType}/upload`,
      {
        method: "POST",
        body: uploadForm,
      },
    );

    const uploadData =
      (await uploadResponse.json()) as CloudinaryUploadResult & {
        error?: { message?: string };
      };

    if (!uploadResponse.ok) {
      throw new Error(
        uploadData.error?.message || "Gagal mengunggah file ke Cloudinary.",
      );
    }

    const attachResult = await attachReviewMediaAction(
      currentReviewId,
      mediaType,
      uploadData.public_id,
    );

    if (!attachResult.success || !attachResult.mediaId) {
      throw new Error(
        attachResult.message || "Gagal menyimpan media ulasan.",
      );
    }

    setMedia((current) => [
      ...current,
      {
        id: attachResult.mediaId!,
        type: mediaType,
        url: uploadData.secure_url,
        format: uploadData.format,
        bytes: uploadData.bytes,
      },
    ]);

    toast.success(attachResult.message);
  }

  function handleImageSelection(
    event: React.ChangeEvent<HTMLInputElement>,
  ) {
    const files = Array.from(event.target.files ?? []);
    event.target.value = "";

    if (files.length === 0 || isPending) return;

    startTransition(async () => {
      try {
        const remaining = 5 - imageCount;

        if (remaining <= 0) {
          toast.error("Maksimal 5 foto untuk setiap ulasan.");
          return;
        }

        if (files.length > remaining) {
          toast.error(
            `Kamu hanya dapat menambahkan ${remaining} foto lagi.`,
          );
          return;
        }

        for (const file of files) {
          if (!IMAGE_TYPES.includes(file.type)) {
            throw new Error(
              "Format foto harus JPEG, PNG, atau WebP.",
            );
          }

          if (file.size > MAX_IMAGE_SIZE) {
            throw new Error(
              "Ukuran setiap foto maksimal 5 MB.",
            );
          }
        }

        const currentReviewId = await ensureReviewId();

        if (!currentReviewId) return;

        for (const file of files) {
          await uploadSingleFile(
            file,
            "IMAGE",
            currentReviewId,
          );
        }
      } catch (error) {
        toast.error(
          error instanceof Error
            ? error.message
            : "Terjadi kesalahan saat mengunggah foto.",
        );
      }
    });
  }

  function handleVideoSelection(
    event: React.ChangeEvent<HTMLInputElement>,
  ) {
    const file = event.target.files?.[0];
    event.target.value = "";

    if (!file || isPending) return;

    startTransition(async () => {
      try {
        if (videoCount >= 1) {
          throw new Error(
            "Maksimal 1 video untuk setiap ulasan.",
          );
        }

        if (!VIDEO_TYPES.includes(file.type)) {
          throw new Error("Format video harus MP4 atau WebM.");
        }

        if (file.size > MAX_VIDEO_SIZE) {
          throw new Error("Ukuran video maksimal 50 MB.");
        }

        const currentReviewId = await ensureReviewId();

        if (!currentReviewId) return;

        await uploadSingleFile(
          file,
          "VIDEO",
          currentReviewId,
        );
      } catch (error) {
        toast.error(
          error instanceof Error
            ? error.message
            : "Terjadi kesalahan saat mengunggah video.",
        );
      }
    });
  }

  function handleDeleteMedia(mediaId: string) {
    if (isPending) return;

    startTransition(async () => {
      try {
        const result = await deleteReviewMediaAction(mediaId);

        if (!result.success) {
          toast.error(result.message);
          return;
        }

        setMedia((current) =>
          current.filter((item) => item.id !== mediaId),
        );

        toast.success(result.message);
      } catch {
        toast.error("Gagal menghapus media ulasan.");
      }
    });
  }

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
          if (result.reviewId) {
            setReviewId(result.reviewId);
          }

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
      {isEditingReview && (
        <div className="rounded-lg border border-primary/20 bg-primary/5 p-3">
          <p className="text-sm font-semibold">
            Kamu sudah mengulas produk ini
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Ini adalah ulasanmu sebelumnya. Kamu dapat memperbarui rating,
            komentar, foto, atau video ulasan.
          </p>
        </div>
      )}

      <div className="space-y-2">
        <p className="text-sm font-semibold">
          {isEditingReview ? "Perbarui Penilaian" : "Berikan Penilaian"}
        </p>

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

      <div className="space-y-3">
        <div>
          <p className="text-sm font-semibold">Foto dan Video Ulasan</p>
          <p className="text-xs text-muted-foreground">
            Maksimal 5 foto (5 MB per foto) dan 1 video (50 MB).
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <input
            ref={imageInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple
            className="hidden"
            disabled={isPending || imageCount >= 5}
            onChange={handleImageSelection}
          />

          <input
            ref={videoInputRef}
            type="file"
            accept="video/mp4,video/webm"
            className="hidden"
            disabled={isPending || videoCount >= 1}
            onChange={handleVideoSelection}
          />

          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isPending || imageCount >= 5}
            onClick={() => imageInputRef.current?.click()}
          >
            <ImagePlus className="size-4" />
            Tambah Foto ({imageCount}/5)
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isPending || videoCount >= 1}
            onClick={() => videoInputRef.current?.click()}
          >
            <Video className="size-4" />
            Tambah Video ({videoCount}/1)
          </Button>
        </div>

        {media.length > 0 && (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {media.map((item) => (
              <div
                key={item.id}
                className="group relative overflow-hidden rounded-lg border border-border bg-background"
              >
                {item.type === "IMAGE" ? (
                  <Image
                    src={item.url}
                    alt="Foto ulasan produk"
                    width={320}
                    height={240}
                    unoptimized
                    className="aspect-square w-full object-cover"
                  />
                ) : (
                  <video
                    src={item.url}
                    controls
                    preload="metadata"
                    className="aspect-square w-full bg-black object-contain"
                  />
                )}

                <button
                  type="button"
                  disabled={isPending}
                  onClick={() => handleDeleteMedia(item.id)}
                  aria-label="Hapus media ulasan"
                  className="absolute right-2 top-2 rounded-md bg-destructive p-2 text-white shadow-sm transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {isPending ? (
                    <LoaderCircle className="size-4 animate-spin" />
                  ) : (
                    <Trash2 className="size-4" />
                  )}
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      <Button
        type="submit"
        disabled={isPending}
        className="w-full sm:w-auto"
      >
        {isPending ? (
          <>
            <LoaderCircle className="size-4 animate-spin" />
            Memproses...
          </>
        ) : (
          isEditingReview ? "Perbarui Ulasan" : "Kirim Ulasan"
        )}
      </Button>
    </form>
  );
}