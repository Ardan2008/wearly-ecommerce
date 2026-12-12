"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { activateProductVariantAction } from "@/components/products/product-actions";

type ProductVariantActivationButtonProps = {
  productId: string;
  variantId: string;
};

export function ProductVariantActivationButton({
  productId,
  variantId,
}: ProductVariantActivationButtonProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [message, setMessage] = useState("");

  function handleActivate() {
    setMessage("");

    startTransition(async () => {
      const result = await activateProductVariantAction(
        productId,
        variantId
      );

      setMessage(result.message);

      if (result.success) {
        router.refresh();
      }
    });
  }

  return (
    <div className="flex flex-col items-start gap-1">
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={handleActivate}
        disabled={isPending}
        className="border-green-200 text-green-700 hover:bg-green-50 hover:text-green-800"
      >
        {isPending ? "Mengaktifkan..." : "Aktifkan Kembali"}
      </Button>

      {message && (
        <p className="max-w-40 text-xs text-muted-foreground">
          {message}
        </p>
      )}
    </div>
  );
}
