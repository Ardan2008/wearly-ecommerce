"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";

import { toggleShippingOptionStatusAction } from "./shipping-option-actions";

type ShippingOptionStatusButtonProps = {
  shippingOptionId: string;
  isActive: boolean;
};

export function ShippingOptionStatusButton({
  shippingOptionId,
  isActive,
}: ShippingOptionStatusButtonProps) {
  const router = useRouter();

  const [isPending, startTransition] = useTransition();
  const [active, setActive] = useState(isActive);

  function handleToggle() {
    startTransition(async () => {
      try {
        const result =
          await toggleShippingOptionStatusAction(shippingOptionId);

        if (!result.success) {
          toast.error(result.error ?? "Gagal mengubah status pengiriman.");
          return;
        }

        const nextActive = result.isActive ?? !active;

        setActive(nextActive);

        toast.success(
          nextActive
            ? "Layanan pengiriman berhasil diaktifkan."
            : "Layanan pengiriman berhasil dinonaktifkan.",
        );

        router.refresh();
      } catch {
        toast.error("Terjadi kesalahan saat mengubah status pengiriman.");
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
