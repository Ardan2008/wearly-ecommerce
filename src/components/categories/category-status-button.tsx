"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";

import { toggleCategoryStatusAction } from "./category-actions";

type CategoryStatusButtonProps = {
  categoryId: string;
  isActive: boolean;
};

export function CategoryStatusButton({
  categoryId,
  isActive,
}: CategoryStatusButtonProps) {
  const router = useRouter();

  const [isPending, startTransition] = useTransition();
  const [active, setActive] = useState(isActive);

  function handleToggle() {
    startTransition(async () => {
      try {
        const result = await toggleCategoryStatusAction(categoryId);

        if (!result.success) {
          toast.error(result.error ?? "Gagal mengubah status kategori.");
          return;
        }

        const nextActive = result.isActive ?? !active;

        setActive(nextActive);

        toast.success(
          nextActive
            ? "Kategori berhasil diaktifkan."
            : "Kategori berhasil dinonaktifkan.",
        );

        router.refresh();
      } catch {
        toast.error("Terjadi kesalahan saat mengubah status kategori.");
      }
    });
  }

  return (
    <Button
      type="button"
      variant={active ? "outline" : "default"}
      size="sm"
      onClick={handleToggle}
      disabled={isPending}
      className="h-8 px-3 text-xs"
    >
      {isPending
        ? "Memproses..."
        : active
          ? "Nonaktifkan"
          : "Aktifkan"}
    </Button>
  );
}